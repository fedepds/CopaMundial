"""Integration tests for transferir/aceptar/rechazar transferencia — verifies real DB state."""

from controllers.entradas import (
    transferir_entrada,
    aceptar_transferencia,
    rechazar_transferencia,
)
from constants import (
    ESTADO_TRANSFERENCIA_PENDIENTE,
    ESTADO_TRANSFERENCIA_ACEPTADA,
    ESTADO_TRANSFERENCIA_RECHAZADA,
)
from tests.integration.conftest import _insert_emisor_entrada, _fetch_one


# ── transferir_entrada ────────────────────────────────────────────────────────

def test_transferir_crea_fila_en_db():
    id_entrada, _ = _insert_emisor_entrada()

    data, error = transferir_entrada(id_entrada, "emisor@test.com", "receptor@test.com")

    assert error is None
    row = _fetch_one("SELECT * FROM Transferencia WHERE id = %s", (data["idTransferencia"],))
    assert row is not None
    assert row["idEstadoTransferencia"] == ESTADO_TRANSFERENCIA_PENDIENTE
    assert row["mailClienteRealiza"] == "emisor@test.com"
    assert row["mailClienteRecibe"] == "receptor@test.com"
    assert row["idEntrada"] == id_entrada


def test_transferir_entrada_inexistente():
    data, error = transferir_entrada(9999, "emisor@test.com", "receptor@test.com")

    assert data is None
    assert "no existe o no pertenece" in error
    assert _fetch_one("SELECT * FROM Transferencia LIMIT 1") is None


def test_transferir_a_si_mismo_no_toca_db():
    id_entrada, _ = _insert_emisor_entrada()

    data, error = transferir_entrada(id_entrada, "emisor@test.com", "emisor@test.com")

    assert data is None
    assert "a uno mismo" in error
    assert _fetch_one("SELECT * FROM Transferencia LIMIT 1") is None


def test_transferir_con_pendiente_existente():
    id_entrada, _ = _insert_emisor_entrada()
    # Primera transferencia
    transferir_entrada(id_entrada, "emisor@test.com", "receptor@test.com")

    # Segunda debe fallar (ya hay una pendiente)
    data, error = transferir_entrada(id_entrada, "emisor@test.com", "receptor@test.com")

    assert data is None
    assert "pendiente" in error.lower()
    count = _fetch_one("SELECT COUNT(*) AS n FROM Transferencia")
    assert count["n"] == 1


# ── aceptar_transferencia ─────────────────────────────────────────────────────

def test_aceptar_cambia_dueno_y_estado_en_db():
    id_entrada, _ = _insert_emisor_entrada()
    tf_data, _ = transferir_entrada(id_entrada, "emisor@test.com", "receptor@test.com")
    id_tf = tf_data["idTransferencia"]

    data, error = aceptar_transferencia(id_tf, "receptor@test.com")

    assert error is None
    # Entrada debe pertenecer ahora al receptor
    entrada = _fetch_one("SELECT * FROM Entrada WHERE idEntrada = %s", (id_entrada,))
    assert entrada["mailCliente"] == "receptor@test.com"
    # Transferencia debe estar Aceptada
    tf = _fetch_one("SELECT * FROM Transferencia WHERE id = %s", (id_tf,))
    assert tf["idEstadoTransferencia"] == ESTADO_TRANSFERENCIA_ACEPTADA


def test_aceptar_transferencia_inexistente():
    data, error = aceptar_transferencia(9999, "receptor@test.com")

    assert data is None
    assert "no existe" in error.lower()


def test_aceptar_con_receptor_equivocado():
    id_entrada, _ = _insert_emisor_entrada()
    tf_data, _ = transferir_entrada(id_entrada, "emisor@test.com", "receptor@test.com")

    # Emisor intenta aceptar su propia transferencia
    data, error = aceptar_transferencia(tf_data["idTransferencia"], "emisor@test.com")

    assert data is None
    # La entrada sigue siendo del emisor
    entrada = _fetch_one("SELECT * FROM Entrada WHERE idEntrada = %s", (id_entrada,))
    assert entrada["mailCliente"] == "emisor@test.com"


# ── rechazar_transferencia ────────────────────────────────────────────────────

def test_rechazar_cambia_estado_en_db():
    id_entrada, _ = _insert_emisor_entrada()
    tf_data, _ = transferir_entrada(id_entrada, "emisor@test.com", "receptor@test.com")
    id_tf = tf_data["idTransferencia"]

    data, error = rechazar_transferencia(id_tf, "receptor@test.com")

    assert error is None
    tf = _fetch_one("SELECT * FROM Transferencia WHERE id = %s", (id_tf,))
    assert tf["idEstadoTransferencia"] == ESTADO_TRANSFERENCIA_RECHAZADA
    # Entrada sigue siendo del emisor
    entrada = _fetch_one("SELECT * FROM Entrada WHERE idEntrada = %s", (id_entrada,))
    assert entrada["mailCliente"] == "emisor@test.com"


def test_rechazar_transferencia_inexistente():
    data, error = rechazar_transferencia(9999, "receptor@test.com")

    assert data is None
    assert "no encontrada" in error.lower()


def test_rechazar_permite_nueva_transferencia_despues():
    """Después de rechazar, la entrada puede volver a transferirse."""
    id_entrada, _ = _insert_emisor_entrada()
    tf_data, _ = transferir_entrada(id_entrada, "emisor@test.com", "receptor@test.com")
    rechazar_transferencia(tf_data["idTransferencia"], "receptor@test.com")

    # Nueva transferencia debe ser posible
    data2, error2 = transferir_entrada(id_entrada, "emisor@test.com", "receptor@test.com")

    assert error2 is None
    assert data2["idTransferencia"] is not None
