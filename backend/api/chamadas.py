"""CRUD de chamadas em JSON, reaproveitando as regras de serviço."""
from datetime import date

from flask import Blueprint, jsonify, request
from sqlalchemy import case, func

from api.serializers import chamada_json, materia_json, turma_json
from extensions import db
from models import (
    ESTADOS_PRESENCA,
    FREQUENTE,
    REPOSICAO,
    TRANSFERENCIA,
    Chamada,
    Materia,
    Presenca,
    Turma,
)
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
    """Atualiza o estado de presença de um aluno na chamada.

    Aceita também a situação da reposição (``reposicao_pendente``), que só
    é válida quando o estado é ``transferencia``. Transferência fica fora do
    cálculo de frequência (não é presença nem falta).
    """
    corpo = _corpo()
    estado = corpo.get("estado", "")
    if estado not in ESTADOS_PRESENCA:
        return jsonify({"erro": "Estado de presença inválido."}), 400

    reposicao_pendente = corpo.get("reposicao_pendente", False)
    if not isinstance(reposicao_pendente, bool):
        if reposicao_pendente in (0, 1):
            reposicao_pendente = bool(reposicao_pendente)
        else:
            return jsonify({"erro": "Situação da reposição inválida."}), 400
    if estado != TRANSFERENCIA and reposicao_pendente:
        return (
            jsonify(
                {
                    "erro": (
                        "A situação da reposição só se aplica à transferência."
                    )
                }
            ),
            400,
        )

    try:
        resultado = registrar_presenca(
            chamada_id,
            aluno_id,
            estado,
            reposicao_pendente=(
                reposicao_pendente if estado == TRANSFERENCIA else False
            ),
        )
    except ValueError as erro:
        return jsonify({"erro": str(erro)}), 400
    if resultado is None:
        return jsonify({"erro": "Chamada ou aluno não encontrado."}), 404

    totais = (
        db.session.query(
            func.count(Presenca.id),
            func.coalesce(
                func.sum(
                    case(
                        (Presenca.estado.in_((FREQUENTE, REPOSICAO)), 1),
                        else_=0,
                    )
                ),
                0,
            ),
        )
        .filter(
            Presenca.chamada_id == chamada_id,
            Presenca.estado != TRANSFERENCIA,
        )
        .one()
    )
    frequencia = percentual_frequencia_totais(
        totais[0] or 0, totais[1] or 0
    )
    return jsonify(
        {
            "estado": resultado.estado,
            "reposicao_pendente": bool(resultado.reposicao_pendente),
            "observacao": resultado.observacao or "",
            "frequencia": frequencia,
        }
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
