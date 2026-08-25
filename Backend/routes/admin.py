from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity
from controllers.admin import (
    get_estadios_asignados,
    get_sectores_por_estadio,
    update_capacidad_sector,
    get_equipos,
    get_partidos_admin,
    get_partido_admin,
    create_partido,
    update_partido,
    delete_partido,
)
from controllers.auth import require_role
from constants import ROLE_ADMIN

admin_bp = Blueprint("admin", __name__, url_prefix="/admin")


@admin_bp.route("/estadios", methods=["GET"])
@require_role(ROLE_ADMIN)
def get_all():
    return jsonify(get_estadios_asignados(get_jwt_identity()))


@admin_bp.route("/estadios/<int:id_estadio>/sectores", methods=["GET"])
@require_role(ROLE_ADMIN)
def get_sectores(id_estadio):
    data, error = get_sectores_por_estadio(get_jwt_identity(), id_estadio)
    if error:
        return jsonify({"error": error}), 403
    return jsonify(data)


@admin_bp.route("/estadios/<int:id_estadio>/sectores/<int:id_sector>", methods=["PUT"])
@require_role(ROLE_ADMIN)
def update_sector(id_estadio, id_sector):
    body = request.get_json()
    nueva_capacidad = body.get("capacidadMaxima") if body else None
    if nueva_capacidad is None:
        return jsonify({"error": "Se requiere capacidadMaxima"}), 400
    data, error = update_capacidad_sector(get_jwt_identity(), id_estadio, id_sector, nueva_capacidad)
    if error:
        return jsonify({"error": error}), 400
    return jsonify(data)


@admin_bp.route("/equipos", methods=["GET"])
@require_role(ROLE_ADMIN)
def get_equipos_route():
    return jsonify(get_equipos())


@admin_bp.route("/partidos/<int:id_partido>", methods=["GET"])
@require_role(ROLE_ADMIN)
def get_partido_route(id_partido):
    data, error = get_partido_admin(get_jwt_identity(), id_partido)
    if error:
        if "no encontrado" in error.lower():
            return jsonify({"error": error}), 404
        if "autorizado" in error.lower():
            return jsonify({"error": error}), 403
        return jsonify({"error": error}), 500
    return jsonify(data)


@admin_bp.route("/partidos", methods=["GET"])
@require_role(ROLE_ADMIN)
def get_partidos_route():
    return jsonify(get_partidos_admin(get_jwt_identity()))


@admin_bp.route("/partidos", methods=["POST"])
@require_role(ROLE_ADMIN)
def create_partido_route():
    body = request.get_json()
    if not body:
        return jsonify({"error": "Body requerido"}), 400
    for field in ["fecha_hora", "idEquipoLocal", "idEquipoVisitante", "idEstadio", "sectores"]:
        if field not in body:
            return jsonify({"error": f"Campo requerido: {field}"}), 400
    data, error = create_partido(
        get_jwt_identity(),
        body["fecha_hora"],
        body["idEquipoLocal"],
        body["idEquipoVisitante"],
        body["idEstadio"],
        body["sectores"],
    )
    if error:
        return jsonify({"error": error}), 400
    return jsonify(data), 201


@admin_bp.route("/partidos/<int:id_partido>", methods=["PUT"])
@require_role(ROLE_ADMIN)
def update_partido_route(id_partido):
    body = request.get_json()
    if not body:
        return jsonify({"error": "Body requerido"}), 400
    data, error = update_partido(get_jwt_identity(), id_partido, body)
    if error:
        return jsonify({"error": error}), 400
    return jsonify(data)


@admin_bp.route("/partidos/<int:id_partido>", methods=["DELETE"])
@require_role(ROLE_ADMIN)
def delete_partido_route(id_partido):
    data, error = delete_partido(get_jwt_identity(), id_partido)
    if error:
        return jsonify({"error": error}), 400
    return jsonify(data)
