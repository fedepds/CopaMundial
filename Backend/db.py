import os
from contextlib import contextmanager

from mysql.connector import pooling
from dotenv import load_dotenv

load_dotenv()

_pool = None


def _get_pool():
   # el pool global de tamaño fijo; subir DB_POOL_SIZE si el server dev se queda sin conexiones bajo concurrencia.
    global _pool
    if _pool is None:
        _pool = pooling.MySQLConnectionPool(
            pool_name="obligatorio_pool",
            pool_size=int(os.getenv("DB_POOL_SIZE", 5)),
            host=os.getenv("DB_HOST", "localhost"),
            port=int(os.getenv("DB_PORT", 3306)),
            user=os.getenv("DB_USER", "root"),
            password=os.getenv("DB_PASSWORD", ""),
            database=os.getenv("DB_NAME"),
        )
    return _pool


def get_connection():
    # Con pool, conn.close() devuelve la conexion al pool. Esto se usa en get_cursor() para evitar fugas de conexiones.
    return _get_pool().get_connection()


@contextmanager
def get_cursor(dictionary=True):
    """este amigo commitea cuando la query es exitosa, rollback ante excepcion,
    y siempre devuelve la conexion al pool. Evita fugas en las funciones de solo-lectura."""
    conn = get_connection()
    cursor = conn.cursor(dictionary=dictionary)
    try:
        yield cursor
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        cursor.close()
        conn.close()


def call_proc(name, args):
    """Ejecuta un stored procedure y devuelve la tupla de args con los OUT rellenados.

    El SP hace su propio START TRANSACTION / COMMIT / ROLLBACK, asi que la conexion va en
    autocommit: con autocommit=0 el driver deja abierta una transaccion vacia despues del
    COMMIT del SP (el SELECT que lee los OUT la reabre) y quedan dos nociones de transaccion
    peleando por el mismo estado.

    Se setea por sentencia y no con `conn.autocommit = True` a proposito:
      - PooledMySQLConnection no define __setattr__, asi que asignar el atributo escribe en
        el wrapper y nunca llega a la conexion real;
      - y si se lo asignara a la conexion de abajo quedaria pegado: al devolverla al pool,
        _post_connection() reaplica el autocommit *guardado*, y el proximo que agarre esa
        conexion autocommitearia sin saberlo, dejando sin efecto los rollback() de los otros
        controllers.
    `SET autocommit = 1` toca solo la sesion, y el reset del pool la restaura.

    El cursor va sin dictionary=True: con dict, callproc() devuelve un dict en vez de la
    tupla posicional de la que se leen los OUT.

    No envolver esto en get_cursor(): ese context manager commitea/rollbackea por su cuenta
    y aca la transaccion es del procedure.
    """
    conn = get_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("SET autocommit = 1")
        return cursor.callproc(name, args)
    finally:
        cursor.close()
        conn.close()
