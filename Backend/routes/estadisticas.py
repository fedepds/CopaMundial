from flask import Blueprint, jsonify
from flask_jwt_extended import get_jwt_identity
from controllers.estadisticas import (
    get_mayores_compradores,
    get_eventos_mas_vendidos,
    get_recaudacion_eventos,
)
from controllers.auth import require_role
from constants import ROLE_ADMIN

estadisticas_bp = Blueprint("estadisticas", __name__, url_prefix="/estadisticas")


@estadisticas_bp.route("/mayores-compradores", methods=["GET"])
@require_role(ROLE_ADMIN)
def mayores_compradores():
    return jsonify(get_mayores_compradores(get_jwt_identity()))


@estadisticas_bp.route("/eventos-mas-vendidos", methods=["GET"])
@require_role(ROLE_ADMIN)
def eventos_mas_vendidos():
    return jsonify(get_eventos_mas_vendidos(get_jwt_identity()))


@estadisticas_bp.route("/recaudacion-eventos", methods=["GET"])
@require_role(ROLE_ADMIN)
def recaudacion_eventos():
    return jsonify(get_recaudacion_eventos(get_jwt_identity()))
