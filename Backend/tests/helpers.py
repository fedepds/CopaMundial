"""Dobles de prueba para los tests unitarios (sin base de datos real).

Imitan la interfaz mínima de mysql-connector que usan los controllers:
`conn.cursor(dictionary=True)`, `cursor.execute(sql, params)`, `fetchone`,
`fetchall`, `lastrowid`, `rowcount`, y `conn.commit()/rollback()/close()`.
"""

from collections import deque
from contextlib import contextmanager

from mysql.connector import Error as MySQLError
from mysql.connector.errorcode import ER_SIGNAL_EXCEPTION


class FakeCursor:
    def __init__(self, fetchone_results=None, fetchall_results=None,
                 lastrowid=1, rowcount=1):
        # Colas FIFO con los resultados que devolverá cada fetchone/fetchall,
        # en el orden exacto en que el código los consulta.
        self._fetchone = deque(fetchone_results or [])
        self._fetchall = deque(fetchall_results or [])
        self.lastrowid = lastrowid
        self.rowcount = rowcount
        # Registro de cada execute: lista de tuplas (sql, params)
        self.calls = []
        self.closed = False

    def execute(self, sql, params=None):
        self.calls.append((sql, params))

    def fetchone(self):
        return self._fetchone.popleft() if self._fetchone else None

    def fetchall(self):
        return self._fetchall.popleft() if self._fetchall else []

    def close(self):
        self.closed = True


class FakeConnection:
    def __init__(self, cursor):
        self._cursor = cursor
        self.committed = False
        self.rolled_back = False
        self.closed = False

    def cursor(self, dictionary=False):
        return self._cursor

    def commit(self):
        self.committed = True

    def rollback(self):
        self.rolled_back = True

    def close(self):
        self.closed = True


def make_conn(fetchone_results=None, fetchall_results=None, lastrowid=1, rowcount=1):
    """Construye (conn, cursor) listos para inyectar vía patch de get_connection."""
    cursor = FakeCursor(fetchone_results, fetchall_results, lastrowid, rowcount)
    conn = FakeConnection(cursor)
    return conn, cursor


def fake_get_cursor(fetchone_results=None, fetchall_results=None):
    """Cursor + fábrica de contextmanager para parchear `get_cursor` en los controllers
    que ya no pasan por get_connection (comprar_entrada, aceptar_transferencia, ...)."""
    cursor = FakeCursor(fetchone_results, fetchall_results)

    @contextmanager
    def ctx():
        yield cursor

    return cursor, ctx


def fake_call_proc(return_value=None, error_msg=None, errno=ER_SIGNAL_EXCEPTION):
    """Doble de `call_proc`: éxito con return_value (la tupla que devolvería callproc),
    o un error de negocio como los SIGNAL SQLSTATE '45000' que _proc() traduce a (data, error)."""
    def _call(name, args):
        if error_msg is not None:
            raise MySQLError(msg=error_msg, errno=errno)
        return return_value
    return _call


def find_calls(cursor, *needles):
    """Devuelve las llamadas execute cuyo SQL contiene todos los `needles` (case-insensitive)."""
    out = []
    for sql, params in cursor.calls:
        low = sql.lower()
        if all(n.lower() in low for n in needles):
            out.append((sql, params))
    return out
