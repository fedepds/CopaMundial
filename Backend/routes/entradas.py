from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity
from controllers.entradas import (
    get_entradas_by_cliente,
    get_qr_entrada,
    transferir_entrada,
    aceptar_transferencia,
    rechazar_transferencia,
    cancelar_transferencia,
    comprar_entrada,
    cancelar_compra,
    get_transferencias_by_cliente,
    get_transferencias_pendientes,
    validar_entrada,
    get_compras_by_cliente,
)
from controllers.auth import require_role
from constants import ROLE_CLIENT, ROLE_FUNCIONARIO

entradas_bp = Blueprint("entradas", __name__, url_prefix="/entradas")


@entradas_bp.route("/", methods=["GET"])
@require_role(ROLE_CLIENT)
def get_all():
    return jsonify(get_entradas_by_cliente(get_jwt_identity()))


@entradas_bp.route("/<int:id_entrada>/qr", methods=["GET"])
@require_role(ROLE_CLIENT)
def get_qr(id_entrada):
    mail_cliente = get_jwt_identity()
    data, error = get_qr_entrada(id_entrada, mail_cliente)
    if error:
        return jsonify({"error": error}), 400
    return jsonify(data)


@entradas_bp.route("/transferencias", methods=["GET"])
@require_role(ROLE_CLIENT)
def get_transferencias():
    return jsonify(get_transferencias_by_cliente(get_jwt_identity()))


@entradas_bp.route("/transferencias/pendientes", methods=["GET"])
@require_role(ROLE_CLIENT)
def get_pendientes():
    return jsonify(get_transferencias_pendientes(get_jwt_identity()))


@entradas_bp.route("/transferir", methods=["POST"])
@require_role(ROLE_CLIENT)
def transferir():
    body = request.get_json()
    data, error = transferir_entrada(body["idEntrada"], get_jwt_identity(), body["mailReceptor"])
    if error:
        return jsonify({"error": error}), 400
    return jsonify(data)


@entradas_bp.route("/transferencias/<int:id_transferencia>/aceptar", methods=["POST"])
@require_role(ROLE_CLIENT)
def aceptar(id_transferencia):
    data, error = aceptar_transferencia(id_transferencia, get_jwt_identity())
    if error:
        return jsonify({"error": error}), 400
    return jsonify(data)


@entradas_bp.route("/transferencias/<int:id_transferencia>/rechazar", methods=["POST"])
@require_role(ROLE_CLIENT)
def rechazar(id_transferencia):
    data, error = rechazar_transferencia(id_transferencia, get_jwt_identity())
    if error:
        return jsonify({"error": error}), 400
    return jsonify(data)


@entradas_bp.route("/transferencias/<int:id_transferencia>/cancelar", methods=["POST"])
@require_role(ROLE_CLIENT)
def cancelar_transferencia_route(id_transferencia):
    data, error = cancelar_transferencia(id_transferencia, get_jwt_identity())
    if error:
        return jsonify({"error": error}), 400
    return jsonify(data)


@entradas_bp.route("/comprar", methods=["POST"])
@require_role(ROLE_CLIENT)
def comprar():
    body = request.get_json()
    data, error = comprar_entrada(body["id_partido"], body["sectores_ids"], get_jwt_identity())
    if error:
        return jsonify({"error": error}), 400
    return jsonify(data)


@entradas_bp.route("/validar", methods=["POST"])
@require_role(ROLE_FUNCIONARIO)
def validar():
    body = request.get_json()

    data, error = validar_entrada(
        body.get("qr"),
        get_jwt_identity()
    )

    if error:
        return jsonify({"error": error}), 400
    return jsonify(data)


@entradas_bp.route("/compras", methods=["GET"])
@require_role(ROLE_CLIENT)
def get_compras():
    return jsonify(get_compras_by_cliente(get_jwt_identity()))


@entradas_bp.route("/compras/<int:id_compra>/cancelar", methods=["POST"])
@require_role(ROLE_CLIENT)
def cancelar_compra_route(id_compra):
    data, error = cancelar_compra(id_compra, get_jwt_identity())
    if error:
        return jsonify({"error": error}), 400
    return jsonify(data)
