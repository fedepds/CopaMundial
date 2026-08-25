"""Integration tests for comprar_entrada — verifies real DB state after each call."""

import pytest
from controllers.entradas import comprar_entrada
from constants import ESTADO_COMPRA_COMPRADA, COMISION_RATE
from tests.integration.conftest import _insert_available_entrada, _fetch_one

ID_PARTIDO = 86  # Estados Unidos vs Marruecos, estadio 8 (CURDATE()+8d)
PRECIO_SECTOR_1 = 200.00  # sector 1 partido 86 segun seed
PRECIO_SECTOR_2 = 130.00  # sector 2 partido 86 segun seed


def test_compra_exitosa_persiste_en_db():
    _insert_available_entrada(sector=1)

    data, error = comprar_entrada(ID_PARTIDO, [1], "emisor@test.com")

    assert error is None
    compra = _fetch_one("SELECT * FROM Compra WHERE idCompra = %s", (data["idCompra"],))
    assert compra is not None
    assert compra["idEstadoCompra"] == ESTADO_COMPRA_COMPRADA
    assert float(compra["montoTotal"]) == round(PRECIO_SECTOR_1 * (1 + COMISION_RATE), 2)


def test_compra_asigna_mailcliente_en_entrada():
    _insert_available_entrada(sector=1)

    data, error = comprar_entrada(ID_PARTIDO, [1], "emisor@test.com")

    assert error is None
    id_entrada = data["entradas"][0]
    entrada = _fetch_one("SELECT * FROM Entrada WHERE idEntrada = %s", (id_entrada,))
    assert entrada["mailCliente"] == "emisor@test.com"
    assert entrada["idCompra"] == data["idCompra"]


def test_compra_multiples_sectores():
    _insert_available_entrada(sector=1)
    _insert_available_entrada(sector=2)

    data, error = comprar_entrada(ID_PARTIDO, [1, 2], "emisor@test.com")

    assert error is None
    assert len(data["entradas"]) == 2
    monto_esperado = round((PRECIO_SECTOR_1 + PRECIO_SECTOR_2) * (1 + COMISION_RATE), 2)
    assert data["montoTotal"] == monto_esperado

    compra = _fetch_one("SELECT * FROM Compra WHERE idCompra = %s", (data["idCompra"],))
    assert float(compra["montoTotal"]) == monto_esperado


def test_compra_sin_entrada_disponible_no_persiste():
    # No hay Entradas en la BD → la compra debe hacer rollback

    data, error = comprar_entrada(ID_PARTIDO, [1], "emisor@test.com")

    assert data is None
    assert "No hay suficientes entradas" in error

    # No debe haber quedado ninguna Compra en la BD
    compra = _fetch_one("SELECT * FROM Compra LIMIT 1")
    assert compra is None


def test_compra_sector_no_habilitado():
    data, error = comprar_entrada(ID_PARTIDO, [99], "emisor@test.com")

    assert data is None
    assert "no esta habilitado" in error


def test_compra_cliente_inexistente():
    _insert_available_entrada(sector=1)

    data, error = comprar_entrada(ID_PARTIDO, [1], "noexiste@test.com")

    assert data is None
    assert "El cliente no existe" in error


def test_compra_dos_compradores_misma_entrada_segundo_falla():
    """Race: si dos compras intentan la misma Entrada, la segunda hace rollback."""
    _insert_available_entrada(sector=1)  # solo 1 entrada disponible

    data1, error1 = comprar_entrada(ID_PARTIDO, [1], "emisor@test.com")
    data2, error2 = comprar_entrada(ID_PARTIDO, [1], "receptor@test.com")

    assert error1 is None
    assert data2 is None  # segunda compra no encontró Entrada libre

    # Solo 1 Compra debe existir en la BD
    count = _fetch_one("SELECT COUNT(*) AS n FROM Compra")
    assert count["n"] == 1
