"""Cursos para seletores (somente leitura por enquanto)."""
from flask import Blueprint, jsonify

from api.serializers import curso_json
from models import Curso

cursos_api = Blueprint("api_cursos", __name__)


@cursos_api.route("/cursos")
def listar():
    cursos = Curso.query.order_by(Curso.nome).all()
    return jsonify({"cursos": [curso_json(curso) for curso in cursos]})
