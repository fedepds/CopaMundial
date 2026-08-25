from db import get_cursor
from constants import COMISION_RATE


# Las estadisticas se acotan a los estadios que administra el admin que las pide:



def get_mayores_compradores(mail_admin):
    with get_cursor() as cursor:
        cursor.execute("""
            SELECT
                c.mailCliente,
                u.nombre,
                u.apellido,
                COUNT(DISTINCT c.idCompra) AS cantidadCompras
            FROM Compra c
            JOIN Usuario u ON u.mail = c.mailCliente
            JOIN Entrada e ON e.idCompra = c.idCompra
            WHERE c.idEstadoCompra = 2   -- confirmada
              AND e.idEstadio IN (SELECT idEstadio FROM Adm_Administra_Estadio WHERE mailAdministrador = %s)
            GROUP BY c.mailCliente, u.nombre, u.apellido
            ORDER BY cantidadCompras DESC
            LIMIT 10
        """, (mail_admin,))
        return cursor.fetchall()


def get_eventos_mas_vendidos(mail_admin):
    with get_cursor() as cursor:
        cursor.execute("""
            SELECT
                p.idPartido,
                el.nombre AS equipoLocal,
                ev.nombre AS equipoVisitante,
                p.fecha_hora,
                COUNT(e.idEntrada) AS entradasVendidas
            FROM Entrada e
            JOIN Compra c ON c.idCompra = e.idCompra
            JOIN Partido p ON p.idPartido = e.idPartido
            JOIN Equipo el ON el.idEquipo = p.idEquipoLocal
            JOIN Equipo ev ON ev.idEquipo = p.idEquipoVisitante
            WHERE c.idEstadoCompra = 2   -- confirmada
              AND e.idEstadio IN (SELECT idEstadio FROM Adm_Administra_Estadio WHERE mailAdministrador = %s)
            GROUP BY p.idPartido, el.nombre, ev.nombre, p.fecha_hora
            ORDER BY entradasVendidas DESC
            LIMIT 10
        """, (mail_admin,))
        return cursor.fetchall()


def get_recaudacion_eventos(mail_admin):
    with get_cursor() as cursor:
        cursor.execute("""
            SELECT
                p.idPartido,
                el.nombre AS equipoLocal,
                ev.nombre AS equipoVisitante,
                p.fecha_hora,
                SUM(cp.cantidadEntradas) AS entradasVendidas,
                SUM(cp.montoTotal)       AS total
            FROM (
                SELECT c.idCompra, c.montoTotal,
                       MIN(e.idPartido)    AS idPartido,
                       COUNT(e.idEntrada)  AS cantidadEntradas
                FROM Compra c
                JOIN Entrada e ON e.idCompra = c.idCompra
                WHERE c.idEstadoCompra = 2   -- confirmada
                  AND e.idEstadio IN (SELECT idEstadio FROM Adm_Administra_Estadio WHERE mailAdministrador = %s)
                GROUP BY c.idCompra, c.montoTotal
            ) cp
            JOIN Partido p ON p.idPartido = cp.idPartido
            JOIN Equipo el ON el.idEquipo = p.idEquipoLocal
            JOIN Equipo ev ON ev.idEquipo = p.idEquipoVisitante
            GROUP BY p.idPartido, el.nombre, ev.nombre, p.fecha_hora
            ORDER BY total DESC
            LIMIT 10
        """, (mail_admin,))
        rows = cursor.fetchall()

    # Para mostrar el detalle del subtotal (comision)
    for r in rows:
        total = float(r["total"])
        subtotal = round(total / (1 + COMISION_RATE), 2)
        r["total"] = round(total, 2)
        r["subtotal"] = subtotal
        r["comision"] = round(total - subtotal, 2)

    return rows
