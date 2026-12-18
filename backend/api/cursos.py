"""CRUD de cursos em JSON, reaproveitando validação e regras existentes."""
from flask import Blueprint, jsonify, request

from api.serializers import curso_json
from api.validacao_json import FormJSON
from extensions import db
from models import Curso
from services.cursos import salvar_curso

cursos_api = Blueprint("api_cursos", __name__)


def _corpo():
    return request.get_json(silent=True) or {}


def _erro_validacao(mensagens):
    campos = {}
    if any("curso" in mensagem.lower() for mensagem in mensagens):
        campos["nome"] = mensagens[0]
    if any("matéria" in mensagem.lower() for mensagem in mensagens):
        campos["materias"] = mensagens[0]
    return (
        jsonify(
            {
                "erro": mensagens[0] if mensagens else "Dados inválidos.",
                "campos": campos,
            }
        ),
        400,
    )


@cursos_api.route("/cursos")
def listar():
    cursos = Curso.query.order_by(Curso.nome).all()
    return jsonify({"cursos": [curso_json(curso) for curso in cursos]})


@cursos_api.route("/cursos/<int:curso_id>")
def detalhar(curso_id):
    curso = db.session.get(Curso, curso_id)
    if curso is None:
        return jsonify({"erro": "Curso não encontrado."}), 404
    return jsonify({"curso": curso_json(curso)})


@cursos_api.route("/cursos", methods=["POST"])
def criar():
    curso, erros = salvar_curso(None, FormJSON(_corpo()))
    if erros:
        return _erro_validacao(erros)
    return jsonify({"curso": curso_json(curso), "mensagem": "Curso salvo."}), 201


@cursos_api.route("/cursos/<int:curso_id>", methods=["PATCH"])
def editar(curso_id):
    curso = db.session.get(Curso, curso_id)
    if curso is None:
        return jsonify({"erro": "Curso não encontrado."}), 404

    corpo = _corpo()
    dados = {
        "nome": curso.nome,
        "descricao": curso.descricao,
    }
    for campo in dados:
        if campo in corpo:
            dados[campo] = corpo[campo]

    materias = corpo["materias"] if "materias" in corpo else None
    curso, erros = salvar_curso(curso, FormJSON(dados), materias=materias)
    if erros:
        return _erro_validacao(erros)
    return jsonify({"curso": curso_json(curso), "mensagem": "Curso salvo."})


@cursos_api.route("/cursos/<int:curso_id>", methods=["DELETE"])
def excluir(curso_id):
    curso = db.session.get(Curso, curso_id)
    if curso is None:
        return jsonify({"erro": "Curso não encontrado."}), 404

    nome = curso.nome
    db.session.delete(curso)
    db.session.commit()
    return jsonify({"mensagem": f"Curso '{nome}' removido."})
