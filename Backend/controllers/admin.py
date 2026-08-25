import uuid
from datetime import datetime
from db import get_connection, get_cursor


def _admin_manages_estadio(cursor, mail_admin, id_estadio):
    cursor.execute(
        "SELECT 1 FROM Adm_Administra_Estadio WHERE mailAdministrador = %s AND idEstadio = %s",
        (mail_admin, id_estadio)
    )
    return cursor.fetchone() is not None


def get_partido_admin(mail_admin, id_partido):
    conn = get_connection()
    cursor = conn.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT p.idPartido, p.fecha_hora,
                   p.idEquipoLocal, el.nombre AS equipo_local,
                   p.idEquipoVisitante, ev.nombre AS equipo_visitante,
                   e.idEstadio, e.nombre AS estadio, e.ciudad
            FROM Partido p
            JOIN Equipo el ON el.idEquipo = p.idEquipoLocal
            JOIN Equipo ev ON ev.idEquipo = p.idEquipoVisitante
            JOIN Partido_Habilitado_Sector phs ON phs.idPartido = p.idPartido
            JOIN Estadio e ON e.idEstadio = phs.idEstadio
            WHERE p.idPartido = %s
            GROUP BY p.idPartido, p.fecha_hora, p.idEquipoLocal, el.nombre,
                     p.idEquipoVisitante, ev.nombre, e.idEstadio, e.nombre, e.ciudad
            LIMIT 1
        """, (id_partido,))
        partido = cursor.fetchone()

        if not partido:
            return None, "Partido no encontrado"

        if not _admin_manages_estadio(cursor, mail_admin, partido["idEstadio"]):
            return None, "No autorizado para este partido"

        cursor.execute("""
            SELECT phs.idSector, s.nombre, s.capacidadMaxima, phs.precio
            FROM Partido_Habilitado_Sector phs
            JOIN Sector s ON s.idSector = phs.idSector AND s.idEstadio = phs.idEstadio
            WHERE phs.idPartido = %s
        """, (id_partido,))
        partido["sectores"] = cursor.fetchall()

        return partido, None

    except Exception as e:
        return None, str(e)

    finally:
        cursor.close()
        conn.close()


def get_estadios_asignados(mail_admin):
    with get_cursor() as cursor:
        cursor.execute("""
            SELECT e.idEstadio, e.nombre, pais, ciudad,
            SUM(s.capacidadMaxima) AS capacidad
            FROM Estadio e
            JOIN Sector s ON s.idEstadio = e.idEstadio
            WHERE e.idEstadio IN (SELECT idEstadio FROM Adm_Administra_Estadio WHERE mailAdministrador = %s)
            GROUP BY e.idEstadio, e.nombre, e.pais, e.ciudad
        """, (mail_admin,))
        return cursor.fetchall()


def get_sectores_por_estadio(mail_admin, id_estadio):
    with get_cursor() as cursor:
        if not _admin_manages_estadio(cursor, mail_admin, id_estadio):
            return None, "No autorizado o estadio inexistente"

        cursor.execute(
            "SELECT idSector, nombre, capacidadMaxima FROM Sector WHERE idEstadio = %s",
            (id_estadio,)
        )
        return cursor.fetchall(), None


def update_capacidad_sector(mail_admin, id_estadio, id_sector, nueva_capacidad):
    conn = get_connection()
    cursor = conn.cursor(dictionary=True)

    try:
        if not _admin_manages_estadio(cursor, mail_admin, id_estadio):
            return None, "No autorizado o estadio inexistente"

        cursor.execute(
            "SELECT 1 FROM Sector WHERE idSector = %s AND idEstadio = %s",
            (id_sector, id_estadio)
        )
        if not cursor.fetchone():
            return None, "Sector no encontrado"

        if not isinstance(nueva_capacidad, int) or nueva_capacidad <= 0:
            return None, "La capacidad debe ser un número entero positivo"

        cursor.execute("""
            SELECT MAX(cnt) AS max_vendidas
            FROM (
                SELECT COUNT(*) AS cnt
                FROM Entrada
                WHERE idSector = %s AND idEstadio = %s AND mailCliente IS NOT NULL
                GROUP BY idPartido
            ) sub
        """, (id_sector, id_estadio))
        resultado = cursor.fetchone()
        max_vendidas = resultado["max_vendidas"] or 0

        if nueva_capacidad < max_vendidas:
            return None, f"La nueva capacidad ({nueva_capacidad}) es menor que las entradas ya vendidas ({max_vendidas})"

        cursor.execute(
            "UPDATE Sector SET capacidadMaxima = %s WHERE idSector = %s AND idEstadio = %s",
            (nueva_capacidad, id_sector, id_estadio)
        )
        conn.commit()
        return {"idSector": id_sector, "idEstadio": id_estadio, "capacidadMaxima": nueva_capacidad}, None

    except Exception as e:
        conn.rollback()
        return None, str(e)

    finally:
        cursor.close()
        conn.close()


def get_equipos():
    with get_cursor() as cursor:
        cursor.execute("SELECT idEquipo, nombre FROM Equipo ORDER BY nombre")
        return cursor.fetchall()


def get_partidos_admin(mail_admin):
    with get_cursor() as cursor:
        cursor.execute("""
            SELECT p.idPartido, p.fecha_hora,
                   el.nombre AS equipo_local,
                   ev.nombre AS equipo_visitante,
                   e.idEstadio, e.nombre AS estadio, e.ciudad
            FROM Partido p
            JOIN Equipo el ON el.idEquipo = p.idEquipoLocal
            JOIN Equipo ev ON ev.idEquipo = p.idEquipoVisitante
            JOIN Partido_Habilitado_Sector phs ON phs.idPartido = p.idPartido
            JOIN Estadio e ON e.idEstadio = phs.idEstadio
            WHERE phs.idEstadio IN (
                SELECT idEstadio FROM Adm_Administra_Estadio WHERE mailAdministrador = %s
            )
            GROUP BY p.idPartido, p.fecha_hora, el.nombre, ev.nombre, e.idEstadio, e.nombre, e.ciudad
            ORDER BY p.fecha_hora DESC
        """, (mail_admin,))
        return cursor.fetchall()


def create_partido(mail_admin, fecha_hora, id_equipo_local, id_equipo_visitante, id_estadio, sectores):
    try:
        fecha_dt = datetime.fromisoformat(fecha_hora)
    except (ValueError, TypeError):
        return None, "Formato de fecha inválido. Use ISO 8601 (ej: 2027-01-01T20:00:00)"

    if fecha_dt <= datetime.now():
        return None, "La fecha del partido debe ser futura"

    if id_equipo_local == id_equipo_visitante:
        return None, "El equipo local y visitante no pueden ser el mismo"

    if not sectores or not isinstance(sectores, list):
        return None, "Debe especificar al menos un sector"

    conn = get_connection()
    cursor = conn.cursor(dictionary=True)

    try:
        if not _admin_manages_estadio(cursor, mail_admin, id_estadio):
            return None, "No autorizado para este estadio"

        # Validate teams exist
        cursor.execute(
            "SELECT COUNT(*) AS total FROM Equipo WHERE idEquipo IN (%s, %s)",
            (id_equipo_local, id_equipo_visitante)
        )
        if cursor.fetchone()["total"] < 2:
            return None, "Uno o ambos equipos no existen"

        # Validate sectors and capture capacities
        sectores_validados = []
        for s in sectores:
            id_sector = s.get("idSector")
            precio = s.get("precio")
            if id_sector is None or precio is None:
                return None, "Cada sector debe tener idSector y precio"
            cursor.execute(
                "SELECT idSector, capacidadMaxima FROM Sector WHERE idSector = %s AND idEstadio = %s",
                (id_sector, id_estadio)
            )
            sector_db = cursor.fetchone()
            if not sector_db:
                return None, f"El sector {id_sector} no pertenece al estadio {id_estadio}"
            sectores_validados.append({
                "idSector": id_sector,
                "precio": precio,
                "capacidadMaxima": sector_db["capacidadMaxima"]
            })

        # Insert partido
        cursor.execute(
            "INSERT INTO Partido(fecha_hora, idEquipoLocal, idEquipoVisitante) VALUES (%s, %s, %s)",
            (fecha_hora, id_equipo_local, id_equipo_visitante)
        )
        id_partido = cursor.lastrowid

        # Insert Partido_Habilitado_Sector and build entrada rows
        entradas = []
        for s in sectores_validados:
            cursor.execute(
                "INSERT INTO Partido_Habilitado_Sector(idPartido, idSector, idEstadio, precio) VALUES (%s, %s, %s, %s)",
                (id_partido, s["idSector"], id_estadio, s["precio"])
            )
            for _ in range(s["capacidadMaxima"]):
                entradas.append((id_partido, s["idSector"], id_estadio, str(uuid.uuid4())))

        cursor.executemany(
            "INSERT INTO Entrada(idPartido, idSector, idEstadio, codigoGenerado) VALUES (%s, %s, %s, %s)",
            entradas
        )

        conn.commit()
        return {"idPartido": id_partido, "entradasGeneradas": len(entradas)}, None

    except Exception as e:
        conn.rollback()
        return None, str(e)

    finally:
        cursor.close()
        conn.close()


def update_partido(mail_admin, id_partido, body):
    conn = get_connection()
    cursor = conn.cursor(dictionary=True)

    try:
        # Fetch partido and its stadium
        cursor.execute("""
            SELECT p.idPartido, p.fecha_hora, p.idEquipoLocal, p.idEquipoVisitante,
                   ANY_VALUE(phs.idEstadio) AS idEstadio
            FROM Partido p
            JOIN Partido_Habilitado_Sector phs ON phs.idPartido = p.idPartido
            WHERE p.idPartido = %s
            GROUP BY p.idPartido
        """, (id_partido,))
        partido = cursor.fetchone()

        if not partido:
            return None, "Partido no encontrado"

        if not _admin_manages_estadio(cursor, mail_admin, partido["idEstadio"]):
            return None, "No autorizado para este partido"

        if partido["fecha_hora"] <= datetime.now():
            return None, "No se puede modificar un partido ya disputado"

        # Validate new fecha if provided
        nueva_fecha = body.get("fecha_hora")
        if nueva_fecha:
            try:
                if datetime.fromisoformat(nueva_fecha) <= datetime.now():
                    return None, "La nueva fecha debe ser futura"
            except (ValueError, TypeError):
                return None, "Formato de fecha inválido"

        # Validate teams won't be equal after update
        nuevo_local = body.get("idEquipoLocal", partido["idEquipoLocal"])
        nuevo_visitante = body.get("idEquipoVisitante", partido["idEquipoVisitante"])
        if nuevo_local == nuevo_visitante:
            return None, "El equipo local y visitante no pueden ser el mismo"

        # Build dynamic UPDATE for Partido
        fields = []
        params = []
        if "fecha_hora" in body:
            fields.append("fecha_hora = %s")
            params.append(body["fecha_hora"])
        if "idEquipoLocal" in body:
            fields.append("idEquipoLocal = %s")
            params.append(body["idEquipoLocal"])
        if "idEquipoVisitante" in body:
            fields.append("idEquipoVisitante = %s")
            params.append(body["idEquipoVisitante"])

        if fields:
            params.append(id_partido)
            query = "UPDATE Partido SET " + ", ".join(fields) + " WHERE idPartido = %s"
            cursor.execute(query, tuple(params))  # nosemgrep: sqlalchemy-execute-raw-query

        # Update sector prices if provided
        if "sectores" in body:
            for s in body["sectores"]:
                id_sector = s.get("idSector")
                precio = s.get("precio")
                if id_sector is None or precio is None:
                    return None, "Cada sector debe tener idSector y precio"
                cursor.execute(
                    "SELECT 1 FROM Partido_Habilitado_Sector WHERE idPartido = %s AND idSector = %s AND idEstadio = %s",
                    (id_partido, id_sector, partido["idEstadio"])
                )
                if not cursor.fetchone():
                    return None, f"El sector {id_sector} no está habilitado para este partido"
                cursor.execute(
                    "UPDATE Partido_Habilitado_Sector SET precio = %s WHERE idPartido = %s AND idSector = %s AND idEstadio = %s",
                    (precio, id_partido, id_sector, partido["idEstadio"])
                )

        conn.commit()
        return {"idPartido": id_partido, "actualizado": True}, None

    except Exception as e:
        conn.rollback()
        return None, str(e)

    finally:
        cursor.close()
        conn.close()


def delete_partido(mail_admin, id_partido):
    conn = get_connection()
    cursor = conn.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT p.idPartido, ANY_VALUE(phs.idEstadio) AS idEstadio
            FROM Partido p
            JOIN Partido_Habilitado_Sector phs ON phs.idPartido = p.idPartido
            WHERE p.idPartido = %s
            GROUP BY p.idPartido
        """, (id_partido,))
        partido = cursor.fetchone()

        if not partido:
            return None, "Partido no encontrado"

        if not _admin_manages_estadio(cursor, mail_admin, partido["idEstadio"]):
            return None, "No autorizado para este partido"

        cursor.execute(
            "SELECT COUNT(*) AS vendidas FROM Entrada WHERE idPartido = %s AND mailCliente IS NOT NULL",
            (id_partido,)
        )
        if cursor.fetchone()["vendidas"] > 0:
            return None, "No se puede eliminar: hay entradas vendidas para este partido"

        cursor.execute("DELETE FROM Funcionario_Valida_Entrada WHERE idPartido = %s", (id_partido,))
        cursor.execute("DELETE FROM Entrada WHERE idPartido = %s", (id_partido,))
        cursor.execute("DELETE FROM Partido_Habilitado_Sector WHERE idPartido = %s", (id_partido,))
        cursor.execute("DELETE FROM Partido WHERE idPartido = %s", (id_partido,))

        conn.commit()
        return {"eliminado": True, "idPartido": id_partido}, None

    except Exception as e:
        conn.rollback()
        return None, str(e)

    finally:
        cursor.close()
        conn.close()
