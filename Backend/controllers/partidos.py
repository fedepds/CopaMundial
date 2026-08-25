from db import get_cursor

def get_proximos_partidos():
    with get_cursor() as cursor:
        cursor.execute("""
            SELECT p.idPartido, p.fecha_hora,
                l.nombre AS nombre_equipo_local,
                v.nombre AS nombre_equipo_visitante,
                ANY_VALUE(e.nombre) AS nombre_estadio,
                (SELECT COUNT(idEntrada)
                    FROM Entrada en
                    WHERE en.idPartido = p.idPartido
                      AND en.idCompra IS NULL
                      AND en.mailCliente IS NULL
                      AND en.consumido = 0) AS entradasDisponibles
            FROM Partido p
            JOIN Equipo l ON l.idEquipo = p.idEquipoLocal
            JOIN Equipo v ON v.idEquipo = p.idEquipoVisitante
            JOIN Partido_Habilitado_Sector phs ON phs.idPartido = p.idPartido
            JOIN Estadio e ON e.idEstadio = phs.idEstadio
            WHERE p.fecha_hora > NOW()
            GROUP BY p.idPartido, p.fecha_hora, nombre_equipo_local, nombre_equipo_visitante
        """)
        return cursor.fetchall()


def get_partido(id_partido):
    with get_cursor() as cursor:
        # Datos del partido
        cursor.execute("""
            SELECT p.idPartido, p.fecha_hora,
                l.nombre AS local,
                v.nombre AS visitante,
                e.nombre AS estadio, e.ciudad, e.idEstadio
            FROM Partido p
            JOIN Equipo l ON l.idEquipo = p.idEquipoLocal
            JOIN Equipo v ON v.idEquipo = p.idEquipoVisitante
            JOIN Partido_Habilitado_Sector phs ON phs.idPartido = p.idPartido
            JOIN Estadio e ON e.idEstadio = phs.idEstadio
            WHERE p.idPartido = %s
            LIMIT 1
        """, (id_partido,))
        partido = cursor.fetchone()

        # Sectores y entradas disponibles
        cursor.execute("""
            SELECT phs.idSector, phs.precio, s.nombre,
                COUNT(en.idEntrada) AS entradasDisponibles
            FROM Partido_Habilitado_Sector phs
            JOIN Sector s ON s.idSector = phs.idSector AND s.idEstadio = phs.idEstadio
            LEFT JOIN Entrada en ON en.idSector = phs.idSector
                AND en.idEstadio = phs.idEstadio
                AND en.idPartido = phs.idPartido
                AND en.idCompra IS NULL
                AND en.mailCliente IS NULL
                AND en.consumido = 0
            WHERE phs.idPartido = %s
            GROUP BY phs.idSector, s.nombre, s.capacidadMaxima, phs.precio
        """, (id_partido,))
        partido["sectores"] = cursor.fetchall()

    return partido
