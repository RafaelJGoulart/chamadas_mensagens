"""CRUD de matrículas em JSON, reaproveitando validação e serviços existentes."""
from flask import Blueprint, jsonify, request

from api.serializers import matricula_json
from extensions import db
from models import Aluno, Matricula, Turma
from services.matriculas import matricular_aluno
from services.validacao import normalizar_busca

matriculas_api = Blueprint("api_matriculas", __name__)


def _corpo():
    dados = request.get_json(silent=True)
    if dados is None:
        return {}
    if isinstance(dados, dict):
        return dados
    return {}


def _obter(valor, chave, padrao=0):
    """Acesso seguro a dicionário que evita o dict.get() com tipo."""
    if chave in valor:
        try:
            return int(valor[chave])
        except (ValueError, TypeError):
            return padrao
    return padrao


def _erro_validacao(mensagens):
    campos = {}
    if any("aluno" in mensagem.lower() for mensagem in mensagens):
        campos["aluno_id"] = "Selecione um aluno."
    if any("turma" in mensagem.lower() for mensagem in mensagens):
        campos["turma_id"] = "Selecione uma turma."
    return (
        jsonify(
            {
                "erro": mensagens[0] if mensagens else "Dados inválidos.",
                "campos": campos,
            }
        ),
        400,
    )


@matriculas_api.route("/matriculas")
def listar():
    q = request.args.get("q", "").strip()
    matriculas = Matricula.query.join(Aluno).order_by(Aluno.nome).all()
    if q:
        termo = normalizar_busca(q)
        matriculas = [
            m
            for m in matriculas
            if any(
                termo in normalizar_busca(texto)
                for texto in (
                    m.aluno.nome if m.aluno else "",
                    m.turma.nome if m.turma else "",
                    m.turma.curso.nome if m.turma and m.turma.curso else "",
                )
            )
        ]
    return jsonify(
        {
            "matriculas": [matricula_json(m) for m in matriculas],
            "total": len(matriculas),
        }
    )


@matriculas_api.route("/matriculas/<int:matricula_id>")
def detalhar(matricula_id):
    matricula = db.session.get(Matricula, matricula_id)
    if matricula is None:
        return jsonify({"erro": "Matrícula não encontrada."}), 404
    return jsonify({"matricula": matricula_json(matricula)})


@matriculas_api.route("/matriculas", methods=["POST"])
def criar():
    corpo = _corpo()
    if not corpo:
        return _erro_validacao(["Dados inválidos."])
    aluno_id = _obter(corpo, "aluno_id")
    turma_id = _obter(corpo, "turma_id")

    matricula, erros = matricular_aluno(aluno_id, turma_id)
    if erros:
        return _erro_validacao(erros)

    return jsonify({"matricula": matricula_json(matricula), "mensagem": "Matrícula salva."}), 201


@matriculas_api.route("/matriculas/<int:matricula_id>", methods=["PATCH"])
def editar(matricula_id):
    matricula = db.session.get(Matricula, matricula_id)
    if matricula is None:
        return jsonify({"erro": "Matrícula não encontrada."}), 404

    corpo = _corpo()
    aluno_id = _obter(corpo, "aluno_id", matricula.aluno_id)
    turma_id = _obter(corpo, "turma_id", matricula.turma_id)

    if db.session.get(Aluno, aluno_id) is None:
        return _erro_validacao(["Aluno inexistente."])
    turma = db.session.get(Turma, turma_id)
    if turma is None:
        return _erro_validacao(["Turma inexistente."])
    if not turma.ativa:
        return _erro_validacao(["Turma inativa."])

    duplicada = Matricula.query.filter(
        Matricula.id != matricula.id,
        Matricula.aluno_id == aluno_id,
        Matricula.turma_id == turma_id,
    ).first()
    if duplicada is not None:
        return _erro_validacao(["Aluno já matriculado nesta turma."])

    matricula.aluno_id = aluno_id
    matricula.turma_id = turma_id
    if "ativa" in corpo:
        matricula.ativa = bool(corpo["ativa"])

    db.session.commit()
    return jsonify({"matricula": matricula_json(matricula), "mensagem": "Matrícula salva."})


@matriculas_api.route("/matriculas/<int:matricula_id>", methods=["DELETE"])
def excluir(matricula_id):
    matricula = db.session.get(Matricula, matricula_id)
    if matricula is None:
        return jsonify({"erro": "Matrícula não encontrada."}), 404

    nome = f"{matricula.aluno.nome} - {matricula.turma.nome}"
    db.session.delete(matricula)
    db.session.commit()
    return jsonify({"mensagem": f"Matrícula '{nome}' removida."})