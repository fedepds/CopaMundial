from functools import wraps
from flask import jsonify
from flask_jwt_extended import jwt_required, get_jwt
from db import get_connection
from constants import (
    ROLE_ADMIN,
    ROLE_CLIENT,
    ROLE_FUNCIONARIO,
    ESTADO_IDENTIDAD_PENDIENTE,
    ESTADO_IDENTIDAD_VERIFICADA,
)


def require_role(role):
    def decorator(fn):
        @wraps(fn)
        @jwt_required()
        def wrapper(*args, **kwargs):
            if get_jwt().get("rol") != role:
                return jsonify({"error": "No autorizado"}), 403
            return fn(*args, **kwargs)
        return wrapper
    return decorator


def handle_oauth_user(profile):
    """
    Recibe el perfil de Auth0 y garantiza que el usuario exista en la BD.
    Si es nuevo lo crea como Cliente con los datos disponibles.
    Los campos de dirección y documento quedan NULL hasta que complete el perfil.
    Devuelve (user_dict, error).
    """
    mail = profile.get("email")
    if not mail:
        return None, "El perfil de Auth0 no contiene email"

    conn = get_connection()
    cursor = conn.cursor(dictionary=True)

    try:
        cursor.execute("SELECT mail, nombre, apellido, perfilCompleto FROM Usuario WHERE mail = %s", (mail,))
        existing = cursor.fetchone()

        if existing:
            cursor.execute("SELECT mailUsuario FROM Administrador WHERE mailUsuario = %s", (mail,))
            if cursor.fetchone():
                rol = ROLE_ADMIN
            else:
                cursor.execute("SELECT mailUsuario FROM Funcionario WHERE mailUsuario = %s", (mail,))
                rol = ROLE_FUNCIONARIO if cursor.fetchone() else ROLE_CLIENT
            cursor.execute("SELECT idEstadoIdentidad FROM Cliente WHERE mailUsuario = %s", (mail,))
            cli = cursor.fetchone()

            return {
                "mail": existing["mail"],
                "nombre": existing["nombre"],
                "rol": rol,
                "perfilCompleto": bool(existing["perfilCompleto"]),
                # el front lo usa para decidir si muestra el boton de verificar identidad
                "identidadVerificada": bool(cli and cli["idEstadoIdentidad"] == ESTADO_IDENTIDAD_VERIFICADA),
            }, None

        nombre = profile.get("given_name") or (profile.get("name", "").split() or [""])[0]
        apellido = profile.get("family_name") or " ".join((profile.get("name", "").split() or [""])[1:]) or ""

        cursor.execute("""
            INSERT INTO Usuario(mail, nombre, apellido)
            VALUES (%s, %s, %s)
        """, (mail, nombre, apellido))

        # Nace Pendiente: habilita sus transacciones despues, desde el perfil.
        cursor.execute("""
            INSERT INTO Cliente(mailUsuario, idEstadoIdentidad, fechaRegistro)
            VALUES (%s, %s, CURDATE())
        """, (mail, ESTADO_IDENTIDAD_PENDIENTE))

        conn.commit()
        return {
            "mail": mail,
            "nombre": nombre,
            "rol": ROLE_CLIENT,
            "perfilCompleto": False,
            "identidadVerificada": False,
        }, None

    except Exception as e:
        conn.rollback()
        return None, str(e)
    finally:
        cursor.close()
        conn.close()


def get_tipos_documento():
    conn = get_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        cursor.execute("SELECT id, tipo FROM TipoDocumento ORDER BY id")
        return cursor.fetchall(), None
    except Exception as e:
        return None, str(e)
    finally:
        cursor.close()
        conn.close()


def get_perfil(mail):
    conn = get_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        cursor.execute("""
            SELECT u.mail, u.nombre, u.apellido, u.pais, u.localidad,
                   u.calle, u.numeroDireccion, u.codigoPostal, u.numeroDocumento,
                   u.perfilCompleto,
                   t.tipo AS tipoDocumento, t.id AS tipoDocumentoId,
                   c.idEstadoIdentidad, ei.estado AS estadoIdentidad
            FROM Usuario u
            LEFT JOIN TipoDocumento t ON u.tipoDocumento = t.id
            LEFT JOIN Cliente c ON c.mailUsuario = u.mail
            LEFT JOIN Estado_Identidad ei ON ei.id = c.idEstadoIdentidad
            WHERE u.mail = %s
        """, (mail,))
        perfil = cursor.fetchone()
        if not perfil:
            return None, "Usuario no encontrado"

        cursor.execute("SELECT telefono FROM TelefonosUsuario WHERE mailUsuario = %s", (mail,))
        perfil["telefonos"] = [row["telefono"] for row in cursor.fetchall()]
        perfil["identidadVerificada"] = perfil["idEstadoIdentidad"] == ESTADO_IDENTIDAD_VERIFICADA

        return perfil, None
    except Exception as e:
        return None, str(e)
    finally:
        cursor.close()
        conn.close()


def completar_perfil(mail, data):
    campos = ["nombre", "apellido", "pais", "localidad", "calle", "numeroDireccion", "tipoDocumento", "numeroDocumento", "codigoPostal"]
    for campo in campos:
        if not data.get(campo):
            return None, f"Campo requerido: {campo}"

    telefonos = data.get("telefonos")
    if not isinstance(telefonos, list) or len(telefonos) == 0:
        return None, "Se requiere al menos un teléfono"

    conn = get_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        cursor.execute("SELECT id FROM TipoDocumento WHERE id = %s", (data["tipoDocumento"],))
        if not cursor.fetchone():
            return None, "tipoDocumento inválido"

        cursor.execute("""
            UPDATE Usuario
            SET nombre = %s,
                apellido = %s,
                pais = %s,
                localidad = %s,
                calle = %s,
                numeroDireccion = %s,
                tipoDocumento = %s,
                numeroDocumento = %s,
                codigoPostal = %s,
                perfilCompleto = TRUE
            WHERE mail = %s
        """, (
                data["nombre"],
                data["apellido"],
                data["pais"],
                data["localidad"],
                data["calle"],
                data["numeroDireccion"],
                data["tipoDocumento"],
                data["numeroDocumento"],
                data["codigoPostal"],
                mail
        ))

        cursor.execute("DELETE FROM TelefonosUsuario WHERE mailUsuario = %s", (mail,))
        for tel in telefonos:
            cursor.execute("INSERT INTO TelefonosUsuario(mailUsuario, telefono) VALUES (%s, %s)", (mail, tel))

        conn.commit()
        return get_perfil(mail)
    except Exception as e:
        conn.rollback()
        return None, str(e)
    finally:
        cursor.close()
        conn.close()


def get_telefonos(mail):
    conn = get_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        cursor.execute("SELECT telefono FROM TelefonosUsuario WHERE mailUsuario = %s", (mail,))
        return [row["telefono"] for row in cursor.fetchall()], None
    except Exception as e:
        return None, str(e)
    finally:
        cursor.close()
        conn.close()


def eliminar_telefono(mail, telefono):
    conn = get_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        cursor.execute("SELECT COUNT(*) AS cant FROM TelefonosUsuario WHERE mailUsuario = %s", (mail,))
        if cursor.fetchone()["cant"] <= 1:
            return None, "El usuario debe tener al menos un teléfono registrado"

        cursor.execute(
            "DELETE FROM TelefonosUsuario WHERE mailUsuario = %s AND telefono = %s",
            (mail, telefono)
        )
        if cursor.rowcount == 0:
            return None, "Ese teléfono no está registrado"

        conn.commit()
        return get_telefonos(mail)
    except Exception as e:
        conn.rollback()
        return None, str(e)
    finally:
        cursor.close()
        conn.close()


def actualizar_telefonos(mail, telefonos):
    if not isinstance(telefonos, list) or len(telefonos) == 0:
        return None, "Se requiere al menos un teléfono"

    conn = get_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        cursor.execute("DELETE FROM TelefonosUsuario WHERE mailUsuario = %s", (mail,))
        for tel in telefonos:
            cursor.execute("INSERT INTO TelefonosUsuario(mailUsuario, telefono) VALUES (%s, %s)", (mail, tel))

        conn.commit()
        return get_perfil(mail)
    except Exception as e:
        conn.rollback()
        return None, str(e)
    finally:
        cursor.close()
        conn.close()


def verificar_identidad(mail):
    """Marca al cliente como identidad Verificada, que es lo que los procedures exigen
    para comprar y para aceptar transferencias.

    Se pide el perfil completo primero: sin tipo y numero de documento cargados, "verificar
    la identidad" no estaria verificando nada. Es idempotente a proposito, para que un doble
    click en el boton no devuelva error.
    """
    conn = get_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        cursor.execute("""
            SELECT u.perfilCompleto, c.idEstadoIdentidad
            FROM Usuario u
            JOIN Cliente c ON c.mailUsuario = u.mail
            WHERE u.mail = %s
        """, (mail,))
        cliente = cursor.fetchone()

        if not cliente:
            return None, "El usuario no existe como cliente"

        if cliente["idEstadoIdentidad"] == ESTADO_IDENTIDAD_VERIFICADA:
            return {"identidadVerificada": True, "mensaje": "La identidad ya estaba verificada"}, None

        if not cliente["perfilCompleto"]:
            return None, "Completá tu perfil antes de verificar la identidad"

        cursor.execute(
            "UPDATE Cliente SET idEstadoIdentidad = %s WHERE mailUsuario = %s",
            (ESTADO_IDENTIDAD_VERIFICADA, mail)
        )

        conn.commit()
        return {"identidadVerificada": True, "mensaje": "Identidad verificada, ya podés comprar entradas"}, None

    except Exception as e:
        conn.rollback()
        return None, str(e)
    finally:
        cursor.close()
        conn.close()
