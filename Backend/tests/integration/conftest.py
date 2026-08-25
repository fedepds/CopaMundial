"""
Para no utilizar la BD real en los tests, creamos una BD de test espejando los datos de la BD real
"""

import os
import pytest
import mysql.connector
from dotenv import load_dotenv

load_dotenv()

TEST_DB = os.getenv("TEST_DB_NAME", "obligatorio_test")

DB_DIR = os.path.join(os.path.dirname(__file__), "../../../DataBase")
SCHEMA_PATH = os.path.join(DB_DIR, "schema.sql")
SEED_PATH = os.path.join(DB_DIR, "seed.sql")
PROCS_PATH = os.path.join(DB_DIR, "procedures.sql")

# El seed pone los partidos 9..80 en fechas fijas de junio 2026 (ya pasadas) y los 81..90
# relativos a CURDATE(). Los procedures rechazan partidos jugados, asi que los fixtures
# tienen que usar uno futuro. El 86 es CURDATE()+8d: no se vence a media jornada como los
# de "hoy a las 13/17/21", y sus sectores 1/2/3 valen 200/130/450 en el seed.
ID_PARTIDO_TEST = 86
ID_ESTADIO_TEST = 8


def _conn(database=TEST_DB):
    return mysql.connector.connect(
        host=os.getenv("DB_HOST", "localhost"),
        port=int(os.getenv("DB_PORT", 3306)),
        user=os.getenv("DB_USER", "root"),
        password=os.getenv("DB_PASSWORD", ""),
        database=database,
        buffered=True,  # evita "Unread result found" cuando un fetchone deja filas sin leer
    )


def _exec_sql_file(path, conn):
    """esto evita los comentarios y los USE en el seed"""
    with open(path) as f:
        text = "\n".join(l for l in f if not l.strip().startswith("--"))
    cur = conn.cursor()
    for raw in text.split(";"):
        stmt = raw.strip()
        if not stmt or stmt.upper().startswith("USE "):
            continue
        try:
            cur.execute(stmt)
        except mysql.connector.Error as e:
            if e.errno != 1050:  
                raise
    conn.commit()
    cur.close()


def _exec_procs_file(path, conn):
    """procedures.sql usa DELIMITER $$ porque los cuerpos tienen ';' adentro: partirlo por
    ';' como al resto lo haria pedazos. Se parte por $$ y se descartan por linea el
    DELIMITER y el USE (el USE vive en el mismo bloque que el primer DROP PROCEDURE, asi
    que filtrarlo por sentencia no alcanza)."""
    with open(path) as f:
        text = "\n".join(
            l for l in f
            if not l.strip().startswith(("--", "DELIMITER", "USE ", "use "))
        )
    cur = conn.cursor()
    for raw in text.split("$$"):
        stmt = raw.strip()
        if stmt:
            cur.execute(stmt)
    conn.commit()
    cur.close()


@pytest.fixture(scope="session", autouse=True)
def setup_test_db():
    """Create test DB, schema and seed data once per session."""
    try:
        admin = mysql.connector.connect(
            host=os.getenv("DB_HOST", "localhost"),
            port=int(os.getenv("DB_PORT", 3306)),
            user=os.getenv("DB_USER", "root"),
            password=os.getenv("DB_PASSWORD", ""),
        )
    except mysql.connector.Error:
        pytest.skip("MySQL not available — skipping integration tests")

    cur = admin.cursor()
    cur.execute(f"DROP DATABASE IF EXISTS `{TEST_DB}`")
    cur.execute(f"CREATE DATABASE `{TEST_DB}` CHARACTER SET utf8mb4")
    admin.commit()
    cur.close()
    admin.close()

    conn = _conn()
    conn.cursor().execute("SET FOREIGN_KEY_CHECKS=0")
    _exec_sql_file(SCHEMA_PATH, conn)
    _exec_sql_file(SEED_PATH, conn)
    _exec_procs_file(PROCS_PATH, conn)
    conn.cursor().execute("SET FOREIGN_KEY_CHECKS=1")
    conn.commit()
    conn.close()


@pytest.fixture(autouse=True)
def patch_db(monkeypatch: pytest.MonkeyPatch):
    """Redirect get_connection in every controller to the test DB."""
    import db
    import controllers.entradas as ce
    import controllers.admin as ca
    # db cubre call_proc y get_cursor, que resuelven get_connection por globals del modulo;
    # ce/ca siguen haciendo falta porque bindearon el nombre al importar.
    monkeypatch.setattr(db, "get_connection", _conn)
    monkeypatch.setattr(ce, "get_connection", _conn)
    monkeypatch.setattr(ca, "get_connection", _conn)


@pytest.fixture(autouse=True)
def clean_transactional():
    """Truncate transactional tables BEFORE each test for isolation."""
    conn = _conn()
    cur = conn.cursor()
    cur.execute("SET FOREIGN_KEY_CHECKS=0")
    for table in ("Funcionario_Valida_Entrada", "Transferencia", "Entrada", "Compra"):
        cur.execute(f"TRUNCATE TABLE {table}")
    cur.execute("SET FOREIGN_KEY_CHECKS=1")
    conn.commit()
    cur.close()
    conn.close()
    yield



def _insert_available_entrada(sector=1):
    """Insert one available Entrada for partido 86 (Estados Unidos vs Marruecos, estadio 8)."""
    conn = _conn()
    cur = conn.cursor()
    cur.execute("""
        INSERT INTO Entrada (idPartido, idSector, idEstadio, codigoGenerado, consumido)
        VALUES (%s, %s, %s, UUID(), 0)
    """, (ID_PARTIDO_TEST, sector, ID_ESTADIO_TEST))
    conn.commit()
    id_entrada = cur.lastrowid
    cur.close()
    conn.close()
    return id_entrada


def _insert_emisor_entrada():
    """Insert a confirmed Compra + one Entrada owned by emisor@test.com.
    Returns (id_entrada, id_compra).
    """
    conn = _conn()
    cur = conn.cursor()
    cur.execute("""
        INSERT INTO Compra (idEstadoCompra, fecha, mailCliente, montoTotal)
        VALUES (2, CURDATE(), 'emisor@test.com', 262.50)
    """)
    id_compra = cur.lastrowid
    cur.execute("""
        INSERT INTO Entrada (idPartido, idSector, idEstadio, mailCliente, idCompra, codigoGenerado, consumido)
        VALUES (%s, 1, %s, 'emisor@test.com', %s, UUID(), 0)
    """, (ID_PARTIDO_TEST, ID_ESTADIO_TEST, id_compra))
    id_entrada = cur.lastrowid
    conn.commit()
    cur.close()
    conn.close()
    return id_entrada, id_compra


def _fetch_one(sql, params=()):
    conn = _conn()
    cur = conn.cursor(dictionary=True)
    cur.execute(sql, params)
    row = cur.fetchone()
    cur.close()
    conn.close()
    return row
