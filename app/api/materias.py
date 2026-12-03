"""CRUD de matérias em JSON, reaproveitando validação existente."""
from flask import Blueprint, jsonify, request

from api.serializers import materia_json
from extensions import db
from models import Curso, Materia
from services.materias import ordenar_materias
from services.validacao import validar_materia

materias_api = Blueprint("api_materias", __name__)


def _corpo():
    return request.get_json(silent=True) or {}


def _erro_nome(mensagem):
    return jsonify({"erro": mensagem, "campos": {"nome": mensagem}}), 400


@materias_api.route("/materias")
def listar():
    consulta = Materia.query
    curso_id = request.args.get("curso_id", type=int)
    if curso_id:
        consulta = consulta.filter_by(curso_id=curso_id)

    resultado = ordenar_materias(consulta.all())
    return jsonify(
        {
            "materias": [
                {
                    **materia_json(materia),
                    "chamadas": materia.chamadas.count(),
                }
                for materia in resultado
            ]
        }
    )


@materias_api.route("/materias", methods=["POST"])
def criar():
    dados = _corpo()
    curso_id = dados.get("curso_id")
    try:
        curso_id = int(curso_id)
    except (TypeError, ValueError):
        return jsonify({"erro": "Curso inválido.", "campos": {}}), 400

    curso = db.session.get(Curso, curso_id)
    if curso is None:
        return jsonify({"erro": "Curso não encontrado.", "campos": {}}), 404

    nome, erros = validar_materia(dados)
    if erros:
        return _erro_nome(erros[0])

    existe = Materia.query.filter_by(curso_id=curso.id, nome=nome).first()
    if existe is not None:
        return _erro_nome("Já existe uma matéria com esse nome neste curso.")

    materia = Materia(curso_id=curso.id, nome=nome)
    db.session.add(materia)
    db.session.commit()
    return jsonify(
        {
            "materia": materia_json(materia),
            "mensagem": "Matéria criada.",
        }
    ), 201


@materias_api.route("/materias/<int:materia_id>", methods=["PATCH"])
def atualizar(materia_id):
    materia = db.session.get(Materia, materia_id)
    if materia is None:
        return jsonify({"erro": "Matéria não encontrada.", "campos": {}}), 404

    nome, erros = validar_materia(_corpo())
    if erros:
        return _erro_nome(erros[0])

    existe = Materia.query.filter_by(
        curso_id=materia.curso_id, nome=nome
    ).first()
    if existe is not None and existe.id != materia.id:
        return _erro_nome("Já existe uma matéria com esse nome neste curso.")

    materia.nome = nome
    db.session.commit()
    return jsonify(
        {"materia": materia_json(materia), "mensagem": "Matéria salva."}
    )


@materias_api.route("/materias/<int:materia_id>", methods=["DELETE"])
def excluir(materia_id):
    materia = db.session.get(Materia, materia_id)
    if materia is None:
        return jsonify({"erro": "Matéria não encontrada."}), 404

    if materia.chamadas.count():
        return jsonify(
            {
                "erro": (
                    f"Não é possível excluir '{materia.nome}': há chamadas "
                    "lançadas nessa matéria. Mova as aulas para outra matéria "
                    "antes."
                )
            }
        ), 400

    nome = materia.nome
    db.session.delete(materia)
    db.session.commit()
    return jsonify({"mensagem": f"Matéria '{nome}' removida."})
