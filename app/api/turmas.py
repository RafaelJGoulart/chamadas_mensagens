"""Lista de turmas para seletores (por enquanto, somente leitura)."""
from flask import Blueprint, jsonify, request

from api.serializers import turma_opcao_json
from models import Turma

turmas_api = Blueprint("api_turmas", __name__)


@turmas_api.route("/turmas")
def listar():
    consulta = Turma.query
    ativa = request.args.get("ativa")
    if ativa in ("1", "true", "sim"):
        consulta = consulta.filter_by(ativa=True)
    curso_id = request.args.get("curso_id", type=int)
    if curso_id:
        consulta = consulta.filter_by(curso_id=curso_id)

    turmas = consulta.order_by(Turma.nome).all()
    return jsonify({"turmas": [turma_opcao_json(turma) for turma in turmas]})
