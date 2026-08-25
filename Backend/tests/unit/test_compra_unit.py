"""Tests unitarios de comprar_entrada (controllers.entradas).

La transacción de compra vive en sp_comprar_entradas (ver ../../DataBase/procedures.sql);
acá se testea solo el marshalling Python: validaciones locales, armado de los sectores
para el procedure, traducción de errores de negocio y el mapeo del resultado.
No tocan la base de datos: get_cursor/call_proc se mockean con tests.helpers.
"""

import pytest
from mysql.connector import Error as MySQLError

import controllers.entradas as ce
from controllers.entradas import comprar_entrada
from constants import COMISION_RATE, MAX_ENTRADAS_POR_COMPRA
from tests.helpers import fake_get_cursor, fake_call_proc, find_calls

ESTADIO = {"idEstadio": 8}
FILA_ENTRADA = {"montoTotal": 262.50, "idEntrada": 11}


def _patch_cursor(monkeypatch, fetchall_results=None):
    cursor, ctx = fake_get_cursor(fetchall_results=fetchall_results)
    monkeypatch.setattr(ce, "get_cursor", ctx)
    return cursor


def _patch_call_proc(monkeypatch, **kwargs):
    monkeypatch.setattr(ce, "call_proc", fake_call_proc(**kwargs))


def test_sin_sectores_no_abre_cursor(monkeypatch):
    def boom():
        raise AssertionError("no debería abrirse cursor")
    monkeypatch.setattr(ce, "get_cursor", boom)

    data, error = comprar_entrada(1, [], "client@test.com")

    assert data is None
    assert "al menos una entrada" in error


def test_mas_de_max_entradas_no_abre_cursor(monkeypatch):
    def boom():
        raise AssertionError("no debería abrirse cursor")
    monkeypatch.setattr(ce, "get_cursor", boom)

    sectores = list(range(1, MAX_ENTRADAS_POR_COMPRA + 2))  # 6 sectores
    data, error = comprar_entrada(1, sectores, "client@test.com")

    assert data is None
    assert "No se permiten" in error


def test_partido_sin_sectores_habilitados_no_llama_al_procedure(monkeypatch):
    _patch_cursor(monkeypatch, fetchall_results=[[]])

    def boom(name, args):
        raise AssertionError("no debería llamarse al procedure")
    monkeypatch.setattr(ce, "call_proc", boom)

    data, error = comprar_entrada(1, [1], "client@test.com")

    assert data is None
    assert "no tiene sectores habilitados" in error


def test_error_de_negocio_del_procedure_se_traduce(monkeypatch):
    _patch_cursor(monkeypatch, fetchall_results=[[ESTADIO]])
    _patch_call_proc(monkeypatch, error_msg="El cliente no existe")

    data, error = comprar_entrada(1, [1], "desconocido@test.com")

    assert data is None
    assert error == "El cliente no existe"


def test_error_de_infra_se_propaga(monkeypatch):
    _patch_cursor(monkeypatch, fetchall_results=[[ESTADIO]])
    _patch_call_proc(monkeypatch, error_msg="Deadlock found", errno=1213)  # ER_LOCK_DEADLOCK

    with pytest.raises(MySQLError):
        comprar_entrada(1, [1], "client@test.com")


def test_compra_exitosa_agrupa_sectores_y_mapea_resultado(monkeypatch):
    cursor = _patch_cursor(monkeypatch, fetchall_results=[[ESTADIO], [FILA_ENTRADA]])
    _patch_call_proc(monkeypatch, return_value=("client@test.com", 1, 8, "[]", 77, 250.0))

    data, error = comprar_entrada(1, [1, 1, 2], "client@test.com")

    assert error is None
    assert data["idCompra"] == 77
    assert data["subtotal"] == 250.0
    assert data["entradas"] == [11]
    assert data["tasaComision"] == COMISION_RATE
    # float(): Flask serializa Decimal como string y el front hace .toFixed()
    assert data["montoTotal"] == 262.50

    select_estadio = find_calls(cursor, "select distinct idestadio")
    assert len(select_estadio) == 1
