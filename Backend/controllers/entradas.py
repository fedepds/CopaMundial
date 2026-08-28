import hmac
import hashlib
import json
import time
from collections import Counter

from mysql.connector import Error as MySQLError
from mysql.connector.errorcode import ER_SIGNAL_EXCEPTION

from db import get_connection, get_cursor, call_proc
from constants import (
    MAX_ENTRADAS_POR_COMPRA,
    MAX_TRANSFERENCIAS_POR_ENTRADA,
    COMISION_RATE,
    ESTADO_COMPRA_COMPRADA,
    ESTADO_TRANSFERENCIA_PENDIENTE,
    ESTADO_TRANSFERENCIA_ACEPTADA,
    ESTADO_TRANSFERENCIA_RECHAZADA,
    ESTADO_TRANSFERENCIA_CANCELADA,
    VENTANA_TOKEN_SEGUNDOS,
    TOKEN_LEN,
)

def _ventana_actual(paso=0):
    return int(time.time() // VENTANA_TOKEN_SEGUNDOS) + paso


def _token(secreto, ventana):
    return hmac.new(
        secreto.encode(),
        str(ventana).encode(),
        hashlib.sha256,
    ).hexdigest()[:TOKEN_LEN]


def _proc(name, args):
    """Llama a un procedure y traduce sus errores de negocio a la convencion (data, error).

    Los SIGNAL SQLSTATE '45000' de los procedures llegan con errno 1644 y el MESSAGE_TEXT
    en .msg, ya redactado para el usuario. Cualquier otro MySQLError (deadlock, FK rota,
    base caida) se propaga: son fallas de infraestructura, no mensajes para mostrar.
    """
    try:
        return call_proc(name, args), None
    except MySQLError as e:
        if e.errno == ER_SIGNAL_EXCEPTION:
            return None, e.msg
        raise


def get_entradas_by_cliente(mail_cliente):
    with get_cursor() as cursor:
        cursor.execute("""
            SELECT e.idEntrada, e.consumido,
                p.fecha_hora,
                l.nombre AS equipo_local,
                v.nombre AS equipo_visitante,
                est.nombre AS estadio,
                s.nombre AS sector,
                EXISTS(
                    SELECT 1 FROM Transferencia t
                    WHERE t.idEntrada = e.idEntrada
                      AND t.idEstadoTransferencia = %s
                ) AS transferencia_pendiente
            FROM Entrada e
            JOIN Partido p ON p.idPartido = e.idPartido
            JOIN Equipo l ON l.idEquipo = p.idEquipoLocal
            JOIN Equipo v ON v.idEquipo = p.idEquipoVisitante
            JOIN Estadio est ON est.idEstadio = e.idEstadio
            JOIN Sector s ON s.idSector = e.idSector AND s.idEstadio = e.idEstadio
            WHERE e.mailCliente = %s
        """, (ESTADO_TRANSFERENCIA_PENDIENTE, mail_cliente))
        return cursor.fetchall()


def get_qr_entrada(id_entrada, mail_cliente):
    conn = get_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        cursor.execute("""
            SELECT codigoGenerado, consumido
            FROM Entrada
            WHERE idEntrada = %s AND mailCliente = %s
        """, (id_entrada, mail_cliente))

        entrada = cursor.fetchone()
        if not entrada:
            return None, "La entrada no existe o no te pertenece"
        if entrada["consumido"] == 1:
            return None, "La entrada ya fue consumida"

        ahora = int(time.time())
        token = _token(entrada["codigoGenerado"], _ventana_actual())
        return {
            "qr": f"{id_entrada}:{token}",
            "expiraEn": VENTANA_TOKEN_SEGUNDOS - (ahora % VENTANA_TOKEN_SEGUNDOS),
            "ventana": VENTANA_TOKEN_SEGUNDOS,
        }, None

    except Exception as e:
        return None, str(e)
    finally:
        cursor.close()
        conn.close()


def comprar_entrada(id_partido, id_sector_array, mail_comprador):
    # Fast-fail local para no ir a la base por un carrito imposible. La autoridad es
    # sp_comprar_entradas, que revalida 1..5 adentro de la transaccion (ver constants.py).
    if not id_sector_array:
        return None, "Selecciona al menos una entrada"
    if len(id_sector_array) > MAX_ENTRADAS_POR_COMPRA:
        return None, "No se permiten mas de " + str(MAX_ENTRADAS_POR_COMPRA) + " entradas por compra."

    # El front manda [1, 1, 2]; el procedure quiere el estadio y las cantidades agrupadas.
    # Las dos cosas se derivan aca para no cambiar el contrato con el front.
    with get_cursor() as cursor:
        cursor.execute(
            "SELECT DISTINCT idEstadio FROM Partido_Habilitado_Sector WHERE idPartido = %s",
            (id_partido,),
        )
        estadios = cursor.fetchall()

    if not estadios:
        return None, "El partido no tiene sectores habilitados"

    id_estadio = estadios[0]["idEstadio"]
    sectores = [{"idSector": s, "cantidad": c} for s, c in Counter(id_sector_array).items()]

    out, error = _proc(
        "sp_comprar_entradas",
        [mail_comprador, id_partido, id_estadio, json.dumps(sectores), 0, 0],
    )
    if error:
        return None, error

    id_compra, subtotal = out[4], float(out[5])

    with get_cursor() as cursor:
        cursor.execute("""
            SELECT c.montoTotal, e.idEntrada
            FROM Compra c
            JOIN Entrada e ON e.idCompra = c.idCompra
            WHERE c.idCompra = %s
            ORDER BY e.idEntrada
        """, (id_compra,))
        filas = cursor.fetchall()

    return {
        "idCompra": id_compra,
        "entradas": [f["idEntrada"] for f in filas],
        "subtotal": subtotal,
        "tasaComision": COMISION_RATE,
        # float(): Flask serializa Decimal como string y el front hace .toFixed()
        "montoTotal": float(filas[0]["montoTotal"]),
        "mensaje": "Compra realizada correctamente"
    }, None


def cancelar_compra(id_compra, mail_cliente):
    """Deshace una compra confirmada. Toda la decision vive en sp_cancelar_compra, que
    relee bajo FOR UPDATE: chequear aca si la compra es cancelable seria un TOCTOU contra
    una transferencia o una validacion en puerta entrando en paralelo."""
    out, error = _proc("sp_cancelar_compra", [id_compra, mail_cliente, 0])
    if error:
        return None, error

    return {
        "idCompra": id_compra,
        # float(): Flask serializa Decimal como string y el front hace .toFixed()/plata()
        "montoReembolsado": float(out[2]),
        "mensaje": "Compra cancelada. Las entradas volvieron a estar disponibles.",
    }, None


def transferir_entrada(id_entrada, mail_emisor, mail_receptor):

    if mail_emisor == mail_receptor:
        return None, "No se puede transferir una entrada a uno mismo"

    conn = get_connection()
    cursor = conn.cursor(dictionary=True)

    try:
        # FOR UPDATE: sp_validar_entrada rechaza las entradas con transferencia pendiente,
        # pero su lock sobre Entrada no alcanza las filas de Transferencia. Tomando aca el
        # mismo lock de Entrada, crear una transferencia y validar la entrada se serializan.
        cursor.execute("""
            SELECT *
            FROM Entrada
            WHERE idEntrada = %s AND mailCliente = %s
            FOR UPDATE
        """, (id_entrada, mail_emisor))

        entrada = cursor.fetchone()

        if not entrada:
            return None, "La entrada no existe o no pertenece al usuario"

        if entrada["consumido"] == 1:
            return None, "No se puede transferir una entrada ya consumida"

        # Sólo se pueden transferir entradas de compras confirmadas
        cursor.execute("""
            SELECT idEstadoCompra
            FROM Compra
            WHERE idCompra = %s
        """, (entrada["idCompra"],))

        compra = cursor.fetchone()

        if not compra or compra["idEstadoCompra"] != ESTADO_COMPRA_COMPRADA:
            return None, "Solo se pueden transferir entradas de compras confirmadas"

        # Contar solo transferencias aceptadas (las pendientes/rechazadas no cuentan)
        cursor.execute("""
            SELECT COUNT(*) AS cantidad
            FROM Transferencia
            WHERE idEntrada = %s AND idEstadoTransferencia = %s
        """, (id_entrada, ESTADO_TRANSFERENCIA_ACEPTADA))

        if cursor.fetchone()["cantidad"] >= MAX_TRANSFERENCIAS_POR_ENTRADA:
            return None, f"La entrada alcanzó el máximo de {MAX_TRANSFERENCIAS_POR_ENTRADA} transferencias"

        # No puede haber dos transferencias pendientes para la misma entrada
        cursor.execute("""
            SELECT id
            FROM Transferencia
            WHERE idEntrada = %s AND idEstadoTransferencia = %s
        """, (id_entrada, ESTADO_TRANSFERENCIA_PENDIENTE))

        if cursor.fetchone():
            return None, "Ya existe una transferencia pendiente para esta entrada"

        cursor.execute("""
            SELECT *
            FROM Cliente
            WHERE mailUsuario = %s
        """, (mail_receptor,))

        if not cursor.fetchone():
            return None, "El receptor no existe como cliente"

        cursor.execute("""
            INSERT INTO Transferencia(idEntrada, mailClienteRealiza, mailClienteRecibe, idEstadoTransferencia)
            VALUES (%s, %s, %s, %s)
        """, (id_entrada, mail_emisor, mail_receptor, ESTADO_TRANSFERENCIA_PENDIENTE))

        id_transferencia = cursor.lastrowid
        conn.commit()
        return {"idTransferencia": id_transferencia, "mensaje": "Solicitud de transferencia enviada"}, None

    except Exception as e:
        conn.rollback()
        return None, str(e)

    finally:
        cursor.close()
        conn.close()


def aceptar_transferencia(id_transferencia, mail_receptor):
    # Pre-lectura solo para el idEntrada de la respuesta: todas las decisiones (estado,
    # destinatario, identidad, consumido, partido jugado, tope de 3) las toma el procedure
    # releyendo bajo FOR UPDATE. Se indexa despues del chequeo de error porque si la
    # transferencia no existe, el que avisa es el SP.
    with get_cursor() as cursor:
        cursor.execute("SELECT idEntrada FROM Transferencia WHERE id = %s", (id_transferencia,))
        transferencia = cursor.fetchone()

    _, error = _proc("sp_aceptar_transferencia", [id_transferencia, mail_receptor])
    if error:
        return None, error

    return {"idEntrada": transferencia["idEntrada"], "mensaje": "Transferencia aceptada"}, None


def rechazar_transferencia(id_transferencia, mail_receptor):
    conn = get_connection()
    cursor = conn.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT *
            FROM Transferencia
            WHERE id = %s AND mailClienteRecibe = %s AND idEstadoTransferencia = %s
        """, (id_transferencia, mail_receptor, ESTADO_TRANSFERENCIA_PENDIENTE))

        if not cursor.fetchone():
            return None, "Transferencia no encontrada, no le pertenece o ya no está pendiente"

        cursor.execute("""
            UPDATE Transferencia
            SET idEstadoTransferencia = %s
            WHERE id = %s
        """, (ESTADO_TRANSFERENCIA_RECHAZADA, id_transferencia))

        conn.commit()
        return {"idTransferencia": id_transferencia, "mensaje": "Transferencia rechazada"}, None

    except Exception as e:
        conn.rollback()
        return None, str(e)

    finally:
        cursor.close()
        conn.close()


def cancelar_transferencia(id_transferencia, mail_cliente):
    conn = get_connection()
    cursor = conn.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT *
            FROM Transferencia
            WHERE id = %s
              AND mailClienteRealiza = %s
              AND idEstadoTransferencia = %s
        """, (id_transferencia, mail_cliente, ESTADO_TRANSFERENCIA_PENDIENTE))

        transferencia = cursor.fetchone()

        if not transferencia:
            return None, "La transferencia no existe, no te pertenece o ya no está pendiente"

        cursor.execute("""
            UPDATE Transferencia
            SET idEstadoTransferencia = %s
            WHERE id = %s
        """, (ESTADO_TRANSFERENCIA_CANCELADA, id_transferencia))

        conn.commit()

        return {"mensaje": "Solicitud de transferencia cancelada"}, None

    except Exception as e:
        conn.rollback()
        return None, str(e)

    finally:
        cursor.close()
        conn.close()


def get_transferencias_by_cliente(mail_cliente):
    with get_cursor() as cursor:
        cursor.execute("""
            SELECT
                t.id,
                t.idEntrada,
                t.mailClienteRealiza,
                t.mailClienteRecibe,
                et.estado,
                t.fecha
            FROM Transferencia t
            JOIN Estado_Transferencia et ON et.id = t.idEstadoTransferencia
            WHERE t.mailClienteRealiza = %s
               OR t.mailClienteRecibe = %s
            ORDER BY t.fecha DESC
        """, (mail_cliente, mail_cliente))
        return cursor.fetchall()


def get_transferencias_pendientes(mail_receptor):
    with get_cursor() as cursor:
        cursor.execute("""
            SELECT
                t.id,
                t.idEntrada,
                t.mailClienteRealiza,
                t.fecha,
                p.fecha_hora,
                l.nombre AS equipo_local,
                v.nombre AS equipo_visitante,
                est.nombre AS estadio,
                s.nombre AS sector
            FROM Transferencia t
            JOIN Entrada e ON e.idEntrada = t.idEntrada
            JOIN Partido p ON p.idPartido = e.idPartido
            JOIN Equipo l ON l.idEquipo = p.idEquipoLocal
            JOIN Equipo v ON v.idEquipo = p.idEquipoVisitante
            JOIN Estadio est ON est.idEstadio = e.idEstadio
            JOIN Sector s ON s.idSector = e.idSector AND s.idEstadio = e.idEstadio
            WHERE t.mailClienteRecibe = %s AND t.idEstadoTransferencia = %s
            ORDER BY t.fecha DESC
        """, (mail_receptor, ESTADO_TRANSFERENCIA_PENDIENTE))
        return cursor.fetchall()


def validar_entrada(qr_leido, mail_funcionario):
    try:
        id_str, token_leido = str(qr_leido).split(":", 1)
        id_entrada = int(id_str)
    except (ValueError, AttributeError):
        return None, "QR inválido"

    # El HMAC se queda en Python: codigoGenerado es el secreto server-side y el token es
    # hmac_sha256(codigoGenerado, floor(epoch/30))[:12]. El procedure no puede calcularlo.
    with get_cursor() as cursor:
        cursor.execute("SELECT codigoGenerado FROM Entrada WHERE idEntrada = %s", (id_entrada,))
        entrada = cursor.fetchone()

    if not entrada:
        return None, "Entrada inexistente"

    secreto = entrada["codigoGenerado"]
    v = _ventana_actual()
    if hmac.compare_digest(token_leido, _token(secreto, v)):
        ventana_ok = v
    elif hmac.compare_digest(token_leido, _token(secreto, v - 1)):
        ventana_ok = v - 1
    else:
        return None, "QR vencido o inválido"

    # consumido / dueño / funcionario / transferencia pendiente los revalida el procedure
    # bajo FOR UPDATE: chequearlos aca seria un TOCTOU.
    _, error = _proc(
        "sp_validar_entrada", [mail_funcionario, id_entrada, token_leido, ventana_ok]
    )
    if error:
        return None, error

    return {
        "mensaje": "Entrada validada correctamente",
        "idEntrada": id_entrada,
        "codigoValidado": token_leido
    }, None


def get_compras_by_cliente(mail_cliente):
    with get_cursor() as cursor:
        cursor.execute("""
            SELECT
                c.idCompra,
                c.fecha,
                ec.estado,
                c.montoTotal,
                COUNT(e.idEntrada) AS cantidadEntradas
            FROM Compra c
            JOIN Estado_Compra ec ON ec.id = c.idEstadoCompra
            LEFT JOIN Entrada e ON e.idCompra = c.idCompra
            WHERE c.mailCliente = %s
            GROUP BY c.idCompra, c.fecha, ec.estado, c.montoTotal
            ORDER BY c.fecha DESC
        """, (mail_cliente,))
        return cursor.fetchall()
