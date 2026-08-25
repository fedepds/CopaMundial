from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from controllers.auth import (
    get_perfil,
    completar_perfil,
    get_tipos_documento,
    verificar_identidad,
    actualizar_telefonos,
    get_telefonos,
    eliminar_telefono,
    require_role,
)
from constants import ROLE_CLIENT

auth_bp = Blueprint("auth", __name__, url_prefix="/auth")


@auth_bp.route("/tipos-documento", methods=["GET"])
def listar_tipos_documento():
    tipos, error = get_tipos_documento()
    if error:
        return jsonify({"error": error}), 500
    return jsonify(tipos)


@auth_bp.route("/perfil", methods=["GET"])
@jwt_required()
def ver_perfil():
    perfil, error = get_perfil(get_jwt_identity())
    if error:
        return jsonify({"error": error}), 404
    return jsonify(perfil)


@auth_bp.route("/perfil", methods=["PUT"])
@require_role(ROLE_CLIENT)
def actualizar_perfil():
    perfil, error = completar_perfil(get_jwt_identity(), request.get_json())
    if error:
        return jsonify({"error": error}), 400
    return jsonify(perfil)


@auth_bp.route("/telefono", methods=["GET"])
@require_role(ROLE_CLIENT)
def listar_telefonos():
    telefonos, error = get_telefonos(get_jwt_identity())
    if error:
        return jsonify({"error": error}), 400
    return jsonify(telefonos)


@auth_bp.route("/telefono", methods=["PUT"])
@require_role(ROLE_CLIENT)
def actualizar_telefono():
    data, error = actualizar_telefonos(get_jwt_identity(), request.get_json().get("telefonos"))
    if error:
        return jsonify({"error": error}), 400
    return jsonify(data)


@auth_bp.route("/telefono", methods=["DELETE"])
@require_role(ROLE_CLIENT)
def borrar_telefono():
    data, error = eliminar_telefono(get_jwt_identity(), request.get_json().get("telefono"))
    if error:
        return jsonify({"error": error}), 400
    return jsonify(data)


@auth_bp.route("/verificar-identidad", methods=["POST"])
@require_role(ROLE_CLIENT)
def verificar():
    data, error = verificar_identidad(get_jwt_identity())
    if error:
        return jsonify({"error": error}), 400
    return jsonify(data)
