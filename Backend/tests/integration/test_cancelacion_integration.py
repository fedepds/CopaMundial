"""Integration tests para cancelar_compra — el foco es que la cancelacion devuelva
exactamente las entradas que la compra saco del stock, y que no lo haga cuando hay un
tercero involucrado (entrada transferida, transferencia pendiente, entrada consumida)."""

from controllers.entradas import comprar_entrada, cancelar_compra
from constants import (
    ESTADO_COMPRA_COMPRADA,
    ESTADO_COMPRA_CANCELADA,
    ESTADO_TRANSFERENCIA_PENDIENTE,
    COMISION_RATE,
)
from tests.integration.conftest import (
    _insert_available_entrada,
    _fetch_one,
    _conn,
    ID_PARTIDO_TEST,
    ID_ESTADIO_TEST,
)

PRECIO_SECTOR_1 = 200.00  # sector 1 partido 86 segun seed


def _disponibles(sector=1):
    """Misma definicion de 'disponible' que usa get_proximos_partidos."""
    return _fetch_one("""
        SELECT COUNT(*) AS n FROM Entrada
        WHERE idPartido = %s AND idSector = %s AND idEstadio = %s
          AND mailCliente IS NULL AND idCompra IS NULL AND consumido = 0
    """, (ID_PARTIDO_TEST, sector, ID_ESTADIO_TEST))["n"]


def _exec(sql, params=()):
    conn = _conn()
    cur = conn.cursor()
    cur.execute(sql, params)
    conn.commit()
    cur.close()
    conn.close()


def _comprar(n=2):
    for _ in range(n):
        _insert_available_entrada(sector=1)
    data, error = comprar_entrada(ID_PARTIDO_TEST, [1] * n, "emisor@test.com")
    assert error is None
    return data


def test_cancelar_devuelve_las_entradas_al_stock():
    antes = _disponibles()
    compra = _comprar(2)
    assert _disponibles() == antes  # las 2 nuevas quedaron reservadas

    data, error = cancelar_compra(compra["idCompra"], "emisor@test.com")

    assert error is None
    assert _disponibles() == antes + 2
    assert data["montoReembolsado"] == round(PRECIO_SECTOR_1 * 2 * (1 + COMISION_RATE), 2)

    fila = _fetch_one("SELECT * FROM Compra WHERE idCompra = %s", (compra["idCompra"],))
    assert fila["idEstadoCompra"] == ESTADO_COMPRA_CANCELADA

    entrada = _fetch_one(
        "SELECT * FROM Entrada WHERE idEntrada = %s", (compra["entradas"][0],)
    )
    assert entrada["mailCliente"] is None
    assert entrada["idCompra"] is None


def test_cancelar_compra_ajena_no_cambia_nada():
    compra = _comprar(1)
    disponibles = _disponibles()

    data, error = cancelar_compra(compra["idCompra"], "receptor@test.com")

    assert data is None
    assert "no te pertenece" in error
    assert _disponibles() == disponibles
    fila = _fetch_one("SELECT * FROM Compra WHERE idCompra = %s", (compra["idCompra"],))
    assert fila["idEstadoCompra"] == ESTADO_COMPRA_COMPRADA


def test_cancelar_con_transferencia_pendiente_no_cambia_nada():
    compra = _comprar(1)
    _exec("""
        INSERT INTO Transferencia (idEntrada, mailClienteRealiza, mailClienteRecibe, idEstadoTransferencia)
        VALUES (%s, 'emisor@test.com', 'receptor@test.com', %s)
    """, (compra["entradas"][0], ESTADO_TRANSFERENCIA_PENDIENTE))
    disponibles = _disponibles()

    data, error = cancelar_compra(compra["idCompra"], "emisor@test.com")

    assert data is None
    assert "transferencia pendiente" in error
    assert _disponibles() == disponibles
    entrada = _fetch_one(
        "SELECT * FROM Entrada WHERE idEntrada = %s", (compra["entradas"][0],)
    )
    assert entrada["mailCliente"] == "emisor@test.com"


def test_cancelar_con_entrada_consumida_no_cambia_nada():
    compra = _comprar(2)
    _exec("UPDATE Entrada SET consumido = 1 WHERE idEntrada = %s", (compra["entradas"][0],))
    disponibles = _disponibles()

    data, error = cancelar_compra(compra["idCompra"], "emisor@test.com")

    assert data is None
    assert "consumidas" in error
    assert _disponibles() == disponibles


def test_cancelar_entrada_ya_transferida_no_se_la_saca_al_tercero():
    # La transferencia aceptada cambia Entrada.mailCliente pero deja idCompra apuntando
    # a la compra original: sin el guard, cancelar le sacaria la entrada al receptor.
    compra = _comprar(1)
    _exec(
        "UPDATE Entrada SET mailCliente = 'receptor@test.com' WHERE idEntrada = %s",
        (compra["entradas"][0],),
    )

    data, error = cancelar_compra(compra["idCompra"], "emisor@test.com")

    assert data is None
    assert "transferida" in error
    entrada = _fetch_one(
        "SELECT * FROM Entrada WHERE idEntrada = %s", (compra["entradas"][0],)
    )
    assert entrada["mailCliente"] == "receptor@test.com"


def test_cancelar_dos_veces_falla_la_segunda():
    compra = _comprar(1)
    _, error = cancelar_compra(compra["idCompra"], "emisor@test.com")
    assert error is None

    data, error = cancelar_compra(compra["idCompra"], "emisor@test.com")

    assert data is None
    assert "confirmadas" in error
