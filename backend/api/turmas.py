"""CRUD de turmas em JSON, reaproveitando validação e regras existentes."""
from flask import Blueprint, jsonify, request

from api.serializers import turma_json
from api.validacao_json import FormJSON
from extensions import db
from models import Turma
from services.turmas import salvar_turma

turmas_api = Blueprint("api_turmas", __name__)


def _corpo():
    return request.get_json(silent=True) or {}


def _erro_validacao(mensagens):
    mapa = {
        "Selecione um curso.": "curso_id",
        "Informe o nome da turma.": "nome",
        "Selecione um dia da semana válido.": "dia_semana",
    }
    campos = {}
    for mensagem in mensagens:
        campo = mapa.get(mensagem)
        if campo:
            campos.setdefault(campo, mensagem)
    return (
        jsonify(
            {
                "erro": mensagens[0] if mensagens else "Dados inválidos.",
                "campos": campos,
            }
        ),
        400,
    )


def _dados_atuais(turma):
    return {
        "curso_id": turma.curso_id,
        "nome": turma.nome,
        "dia_semana": turma.dia_semana,
        "horario_inicio": turma.horario_inicio.strftime("%H:%M")
        if turma.horario_inicio
        else "",
        "horario_fim": turma.horario_fim.strftime("%H:%M")
        if turma.horario_fim
        else "",
        "ativa": bool(turma.ativa),
    }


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
    return jsonify({"turmas": [turma_json(turma) for turma in turmas]})


@turmas_api.route("/turmas/<int:turma_id>")
def detalhar(turma_id):
    turma = db.session.get(Turma, turma_id)
    if turma is None:
        return jsonify({"erro": "Turma não encontrada."}), 404
    return jsonify({"turma": turma_json(turma)})


@turmas_api.route("/turmas", methods=["POST"])
def criar():
    turma, erros = salvar_turma(None, FormJSON(_corpo()))
    if erros:
        return _erro_validacao(erros)
    return jsonify({"turma": turma_json(turma), "mensagem": "Turma salva."}), 201


@turmas_api.route("/turmas/<int:turma_id>", methods=["PATCH"])
def editar(turma_id):
    turma = db.session.get(Turma, turma_id)
    if turma is None:
        return jsonify({"erro": "Turma não encontrada."}), 404

    dados = _dados_atuais(turma)
    corpo = _corpo()
    for campo in dados:
        if campo in corpo:
            dados[campo] = corpo[campo]

    turma, erros = salvar_turma(turma, FormJSON(dados))
    if erros:
        return _erro_validacao(erros)
    return jsonify({"turma": turma_json(turma), "mensagem": "Turma salva."})


@turmas_api.route("/turmas/<int:turma_id>", methods=["DELETE"])
def excluir(turma_id):
    turma = db.session.get(Turma, turma_id)
    if turma is None:
        return jsonify({"erro": "Turma não encontrada."}), 404

    nome = turma.nome
    db.session.delete(turma)
    db.session.commit()
    return jsonify({"mensagem": f"Turma '{nome}' removida."})
