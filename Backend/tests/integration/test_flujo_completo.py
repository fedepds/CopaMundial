"""Flujo completo end-to-end (contra BD real):

  1. Un administrador crea un partido (se generan sus entradas libres).
  2. Un cliente compra una entrada de ese partido.
  3. El cliente genera el QR dinámico de su entrada.
  4. Un funcionario valida (consume) la entrada con ese QR.

Reusa los controllers reales y los datos del seed:
  - admin@test.com administra los estadios 1, 2 y 3.
  - client@test.com es un Cliente verificado.
  - func.metlife@fifa.com es un Funcionario.
"""

from controllers.admin import create_partido
from controllers.entradas import comprar_entrada, get_qr_entrada, validar_entrada
from constants import ESTADO_COMPRA_COMPRADA
from tests.integration.conftest import _fetch_one

ADMIN = "admin@test.com"
CLIENTE = "client@test.com"
FUNCIONARIO = "func.metlife@fifa.com"

ID_ESTADIO = 1   # MetLife — administrado por admin@test.com
ID_SECTOR = 3    # Club Level (la capacidad mas chica del estadio 1)
PRECIO = 100.00


def test_flujo_admin_crea_cliente_compra_funcionario_valida():
    # ── 1. El admin crea el partido ───────────────────────────────────────────
    partido, error = create_partido(
        ADMIN,
        "2027-01-01T20:00:00",
        id_equipo_local=1,       # Argentina
        id_equipo_visitante=2,   # Brasil
        id_estadio=ID_ESTADIO,
        sectores=[{"idSector": ID_SECTOR, "precio": PRECIO}],
    )
    assert error is None, error
    id_partido = partido["idPartido"]
    assert partido["entradasGeneradas"] > 0
    # El sector quedó habilitado con su precio
    phs = _fetch_one(
        "SELECT precio FROM Partido_Habilitado_Sector WHERE idPartido = %s AND idSector = %s",
        (id_partido, ID_SECTOR),
    )
    assert float(phs["precio"]) == PRECIO

    # ── 2. El cliente compra una entrada ──────────────────────────────────────
    compra, error = comprar_entrada(id_partido, [ID_SECTOR], CLIENTE)
    assert error is None, error
    id_entrada = compra["entradas"][0]

    entrada = _fetch_one("SELECT * FROM Entrada WHERE idEntrada = %s", (id_entrada,))
    assert entrada["mailCliente"] == CLIENTE
    assert entrada["idCompra"] == compra["idCompra"]
    assert entrada["consumido"] == 0

    db_compra = _fetch_one("SELECT * FROM Compra WHERE idCompra = %s", (compra["idCompra"],))
    assert db_compra["idEstadoCompra"] == ESTADO_COMPRA_COMPRADA

    # ── 3. El cliente genera el QR dinámico ───────────────────────────────────
    qr_data, error = get_qr_entrada(id_entrada, CLIENTE)
    assert error is None, error
    assert qr_data["qr"].startswith(f"{id_entrada}:")

    # ── 4. El funcionario valida la entrada ───────────────────────────────────
    val, error = validar_entrada(qr_data["qr"], FUNCIONARIO)
    assert error is None, error
    assert val["idEntrada"] == id_entrada

    # La entrada quedó consumida y asociada al funcionario
    entrada = _fetch_one("SELECT * FROM Entrada WHERE idEntrada = %s", (id_entrada,))
    assert entrada["consumido"] == 1
    assert entrada["mailFuncionario"] == FUNCIONARIO

    # Quedó registrada la validación
    validacion = _fetch_one(
        "SELECT * FROM Funcionario_Valida_Entrada WHERE idEntrada = %s AND mailFuncionario = %s",
        (id_entrada, FUNCIONARIO),
    )
    assert validacion is not None

    # ── Idempotencia: no se puede validar dos veces ──────────────────────────
    _, error = validar_entrada(qr_data["qr"], FUNCIONARIO)
    assert error is not None
