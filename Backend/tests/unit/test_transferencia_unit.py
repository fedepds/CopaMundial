"""Tests unitarios de la transferencia de entradas (controllers.entradas).

Mockean get_connection. Validan validaciones, flujo de aceptación en dos pasos,
y commit/rollback de transferir/aceptar/rechazar.
"""

import controllers.entradas as ce
from controllers.entradas import (
    transferir_entrada,
    aceptar_transferencia,
    rechazar_transferencia,
)
from constants import (
    ESTADO_COMPRA_COMPRADA,
    ESTADO_COMPRA_PENDIENTE,
    MAX_TRANSFERENCIAS_POR_ENTRADA,
    ESTADO_TRANSFERENCIA_PENDIENTE,
    ESTADO_TRANSFERENCIA_RECHAZADA,
)
from tests.helpers import make_conn, find_calls, fake_get_cursor, fake_call_proc

ENTRADA = {"idEntrada": 8, "consumido": 0, "idCompra": 1}
COMPRA_VALIDA = {"idEstadoCompra": ESTADO_COMPRA_COMPRADA}
RECEPTOR = {"mailUsuario": "joao.silva@gmail.com"}


def _patch_conn(monkeypatch, conn):
    monkeypatch.setattr(ce, "get_connection", lambda: conn)


# ----------------------------- transferir_entrada -----------------------------

def test_transferir_a_uno_mismo_no_abre_conexion(monkeypatch):
    def boom():
        raise AssertionError("no debería abrirse conexión")
    monkeypatch.setattr(ce, "get_connection", boom)

    data, error = transferir_entrada(8, "a@test.com", "a@test.com")
    assert data is None
    assert "a uno mismo" in error


def test_transferir_entrada_inexistente(monkeypatch):
    conn, cursor = make_conn(fetchone_results=[None])
    _patch_conn(monkeypatch, conn)

    data, error = transferir_entrada(8, "a@test.com", "b@test.com")
    assert data is None
    assert "no existe o no pertenece" in error


def test_transferir_entrada_consumida(monkeypatch):
    consumida = {"idEntrada": 8, "consumido": 1, "idCompra": 1}
    conn, cursor = make_conn(fetchone_results=[consumida])
    _patch_conn(monkeypatch, conn)

    data, error = transferir_entrada(8, "a@test.com", "b@test.com")
    assert data is None
    assert "ya consumida" in error


def test_transferir_compra_no_valida(monkeypatch):
    conn, cursor = make_conn(fetchone_results=[
        ENTRADA,
        {"idEstadoCompra": ESTADO_COMPRA_PENDIENTE},
    ])
    _patch_conn(monkeypatch, conn)

    data, error = transferir_entrada(8, "a@test.com", "b@test.com")
    assert data is None
    assert "compras confirmadas" in error


def test_transferir_supera_maximo(monkeypatch):
    conn, cursor = make_conn(fetchone_results=[
        ENTRADA,
        COMPRA_VALIDA,
        {"cantidad": MAX_TRANSFERENCIAS_POR_ENTRADA},
    ])
    _patch_conn(monkeypatch, conn)

    data, error = transferir_entrada(8, "a@test.com", "b@test.com")
    assert data is None
    assert "máximo" in error


def test_transferir_con_pendiente_existente(monkeypatch):
    conn, cursor = make_conn(fetchone_results=[
        ENTRADA,
        COMPRA_VALIDA,
        {"cantidad": 0},
        {"id": 99},          # ya hay una pendiente
    ])
    _patch_conn(monkeypatch, conn)

    data, error = transferir_entrada(8, "a@test.com", "b@test.com")
    assert data is None
    assert "ya existe una transferencia pendiente" in error.lower()


def test_transferir_receptor_no_cliente(monkeypatch):
    conn, cursor = make_conn(fetchone_results=[
        ENTRADA,
        COMPRA_VALIDA,
        {"cantidad": 0},
        None,                # sin pendiente
        None,                # receptor no es cliente
    ])
    _patch_conn(monkeypatch, conn)

    data, error = transferir_entrada(8, "a@test.com", "b@test.com")
    assert data is None
    assert "receptor no existe" in error


def test_transferir_exitosa_crea_pendiente(monkeypatch):
    conn, cursor = make_conn(
        fetchone_results=[ENTRADA, COMPRA_VALIDA, {"cantidad": 0}, None, RECEPTOR],
        lastrowid=55,
    )
    _patch_conn(monkeypatch, conn)

    data, error = transferir_entrada(8, "a@test.com", "joao.silva@gmail.com")
    assert error is None
    assert data["idTransferencia"] == 55
    assert conn.committed

    inserts = find_calls(cursor, "insert into transferencia")
    assert len(inserts) == 1
    # params = (idEntrada, emisor, receptor, estado)
    assert inserts[0][1][3] == ESTADO_TRANSFERENCIA_PENDIENTE


# ----------------------------- aceptar_transferencia -----------------------------
# El cambio de dueño y de estado ahora vive en sp_aceptar_transferencia (ver
# ../../DataBase/procedures.sql); acá solo se testea la pre-lectura y la traducción
# de errores de negocio que hace _proc().

def _patch_cursor(monkeypatch, fetchone_results=None):
    cursor, ctx = fake_get_cursor(fetchone_results=fetchone_results)
    monkeypatch.setattr(ce, "get_cursor", ctx)
    return cursor


def test_aceptar_no_encontrada(monkeypatch):
    _patch_cursor(monkeypatch, fetchone_results=[None])
    monkeypatch.setattr(ce, "call_proc", fake_call_proc(error_msg="Transferencia no encontrada"))

    data, error = aceptar_transferencia(1, "b@test.com")
    assert data is None
    assert "no encontrada" in error.lower()


def test_aceptar_entrada_consumida(monkeypatch):
    _patch_cursor(monkeypatch, fetchone_results=[{"idEntrada": 8}])
    monkeypatch.setattr(ce, "call_proc", fake_call_proc(error_msg="La entrada ya fue consumida"))

    data, error = aceptar_transferencia(1, "b@test.com")
    assert data is None
    assert "ya fue consumida" in error


def test_aceptar_exitosa_cambia_dueno_y_estado(monkeypatch):
    _patch_cursor(monkeypatch, fetchone_results=[{"idEntrada": 8}])
    monkeypatch.setattr(ce, "call_proc", fake_call_proc(return_value=(1, "camila.rodriguez@gmail.com")))

    data, error = aceptar_transferencia(1, "camila.rodriguez@gmail.com")
    assert error is None
    assert data["idEntrada"] == 8


# ----------------------------- rechazar_transferencia -----------------------------

def test_rechazar_no_encontrada(monkeypatch):
    conn, cursor = make_conn(fetchone_results=[None])
    _patch_conn(monkeypatch, conn)

    data, error = rechazar_transferencia(1, "b@test.com")
    assert data is None
    assert "no encontrada" in error.lower()


def test_rechazar_exitosa(monkeypatch):
    conn, cursor = make_conn(fetchone_results=[{"id": 1}])
    _patch_conn(monkeypatch, conn)

    data, error = rechazar_transferencia(1, "camila.rodriguez@gmail.com")
    assert error is None
    assert data["idTransferencia"] == 1
    assert conn.committed

    upd = find_calls(cursor, "update transferencia")
    assert len(upd) == 1
    assert upd[0][1][0] == ESTADO_TRANSFERENCIA_RECHAZADA
