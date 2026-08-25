# Estos tres numeros estan tambien hardcodeados en DataBase/procedures.sql, que ES la
# autoridad: cualquier cambio va primero alla. Aca se copian para dos cosas que el procedure
# no puede hacer: fallar rapido sin round trip, y mostrar el desglose de comision en la UI.
# Si divergen gana el procedure, que los revalida adentro de la transaccion: una copia
# desactualizada solo puede producir un peor mensaje de error, nunca una compra mal cobrada.
MAX_ENTRADAS_POR_COMPRA = 5
MAX_TRANSFERENCIAS_POR_ENTRADA = 3

COMISION_RATE = 0.05

# QR dinamico: el token de la entrada se deriva del secreto + la ventana de tiempo.
VENTANA_TOKEN_SEGUNDOS = 30
TOKEN_LEN = 12

# Estados de compra (coinciden con los ids de la tabla Estado_Compra)
ESTADO_COMPRA_PENDIENTE = 1
ESTADO_COMPRA_COMPRADA = 2
ESTADO_COMPRA_CANCELADA = 3

# Estados de identidad del cliente (ids fijos de Estado_Identidad).
# Los procedures de compra y de aceptar transferencia exigen VERIFICADA.
ESTADO_IDENTIDAD_PENDIENTE = 1
ESTADO_IDENTIDAD_VERIFICADA = 2
ESTADO_IDENTIDAD_RECHAZADA = 3

ESTADO_TRANSFERENCIA_PENDIENTE = 1
ESTADO_TRANSFERENCIA_ACEPTADA = 2
ESTADO_TRANSFERENCIA_RECHAZADA = 3
ESTADO_TRANSFERENCIA_CANCELADA = 4

ROLE_ADMIN = "admin"
ROLE_CLIENT = "cliente"
ROLE_FUNCIONARIO = "funcionario"
