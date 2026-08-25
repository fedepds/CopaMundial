from flask import Blueprint, jsonify
from controllers.partidos import get_proximos_partidos, get_partido

partidos_bp = Blueprint("partidos", __name__, url_prefix="/partidos")


@partidos_bp.route("/", methods=["GET"])
def get_all():
    return jsonify(get_proximos_partidos())


@partidos_bp.route("/<int:id>", methods=["GET"])
def get_one(id):
    return jsonify(get_partido(id))
