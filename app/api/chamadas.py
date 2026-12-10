"""CRUD de chamadas em JSON, reaproveitando as regras de serviço."""
from datetime import date

from flask import Blueprint, jsonify, request
from sqlalchemy import func

from api.serializers import chamada_json, materia_json, turma_json
from extensions import db
from models import ESTADOS_PRESENCA, Chamada, Materia, Presenca, Turma
from services.chamadas import (
    matriz_da_turma,
    mover_chamada,
    registrar_presenca,
    salvar_chamada,
)
from services.frequencia import percentual_frequencia_totais
from services.materias import ordenar_materias

chamadas_api = Blueprint("api_chamadas", __name__)


def _corpo():
    return request.get_json(silent=True) or {}


def _erro(mensagens):
    mensagem = mensagens[0] if mensagens else "Dados inválidos."
    campos = {}
    if "turma" in mensagem.lower():
        campos["turma_id"] = mensagem
    if "matéria" in mensagem.lower() or "materia" in mensagem.lower():
        campos["materia_id"] = mensagem
    if "data" in mensagem.lower():
        campos["data"] = mensagem
    return jsonify({"erro": mensagem, "campos": campos}), 400


@chamadas_api.route("/chamadas")
def listar():
    consulta = Chamada.query
    turma_id = request.args.get("turma_id", type=int)
    if turma_id:
        consulta = consulta.filter_by(turma_id=turma_id)

    chamadas = consulta.order_by(
        Chamada.data.desc(), Chamada.id.desc()
    ).all()
    return jsonify(
        {
            "chamadas": [chamada_json(chamada) for chamada in chamadas],
            "total": len(chamadas),
        }
    )


@chamadas_api.route("/chamadas/turma/<int:turma_id>")
def por_turma(turma_id):
    """Matriz de presenças da turma, opcionalmente filtrada por matéria."""
    turma = db.session.get(Turma, turma_id)
    if turma is None:
        return jsonify({"erro": "Turma não encontrada."}), 404

    materia_id = request.args.get("materia", type=int)
    materia_atual, chamadas, linhas = matriz_da_turma(turma, materia_id)

    return jsonify(
        {
            "turma": turma_json(turma),
            "materias": [
                materia_json(materia)
                for materia in ordenar_materias(
                    Materia.query.filter_by(curso_id=turma.curso_id).all()
                )
            ],
            "materia_atual_id": materia_atual.id if materia_atual else None,
            "chamadas": [chamada_json(chamada) for chamada in chamadas],
            "linhas": linhas,
            "hoje": date.today().isoformat(),
        }
    )


@chamadas_api.route("/chamadas/<int:chamada_id>")
def detalhar(chamada_id):
    chamada = db.session.get(Chamada, chamada_id)
    if chamada is None:
        return jsonify({"erro": "Chamada não encontrada."}), 404
    return jsonify({"chamada": chamada_json(chamada)})


@chamadas_api.route("/chamadas", methods=["POST"])
def criar():
    chamada, erros = salvar_chamada(None, _corpo())
    if erros:
        return _erro(erros)
    return jsonify(
        {"chamada": chamada_json(chamada), "mensagem": "Chamada salva."}
    ), 201


@chamadas_api.route(
    "/chamadas/<int:chamada_id>/presenca/<int:aluno_id>",
    methods=["PATCH"],
)
def presenca(chamada_id, aluno_id):
    """Atualiza o estado de presença de um aluno na chamada."""
    estado = _corpo().get("estado", "")
    if estado not in ESTADOS_PRESENCA:
        return jsonify({"erro": "Estado de presença inválido."}), 400

    resultado = registrar_presenca(chamada_id, aluno_id, estado)
    if resultado is None:
        return jsonify({"erro": "Chamada ou aluno não encontrado."}), 404

    totais = (
        db.session.query(
            func.count(Presenca.id),
            func.sum(Presenca.estado.in_(("frequente", "reposicao"))),
        )
        .filter(Presenca.chamada_id == chamada_id)
        .one()
    )
    frequencia = percentual_frequencia_totais(totais[0], totais[1] or 0)
    return jsonify(
        {"estado": resultado.estado, "frequencia": frequencia}
    )


@chamadas_api.route(
    "/chamadas/<int:chamada_id>/materia/<int:materia_id>",
    methods=["PATCH"],
)
def mover(chamada_id, materia_id):
    chamada = db.session.get(Chamada, chamada_id)
    if chamada is None:
        return jsonify({"erro": "Chamada não encontrada."}), 404
    materia = db.session.get(Materia, materia_id)
    if materia is None:
        return jsonify({"erro": "Matéria não encontrada."}), 404

    ok, mensagem = mover_chamada(chamada, materia)
    if not ok:
        return jsonify({"erro": mensagem}), 400
    return jsonify({"mensagem": f"Chamada movida para {mensagem}."})


@chamadas_api.route("/chamadas/<int:chamada_id>", methods=["DELETE"])
def excluir(chamada_id):
    chamada = db.session.get(Chamada, chamada_id)
    if chamada is None:
        return jsonify({"erro": "Chamada não encontrada."}), 404

    data = chamada.data.strftime("%d/%m/%Y") if chamada.data else ""
    db.session.delete(chamada)
    db.session.commit()
    return jsonify({"mensagem": f"Chamada de {data} removida."})
