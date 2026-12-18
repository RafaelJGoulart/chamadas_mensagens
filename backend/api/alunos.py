"""CRUD de alunos em JSON, reaproveitando validação e serviços existentes."""
from datetime import date

from flask import Blueprint, jsonify, request

from api.serializers import aluno_json
from api.validacao_json import FormJSON
from extensions import db
from models import STATUS_ALUNO, Aluno, MensagemEnviada
from services.alunos import matricular_em_turma
from services.validacao import normalizar_busca, validar_aluno

alunos_api = Blueprint("api_alunos", __name__)

CAMPOS = ("nome", "telefone", "celular", "comercial", "responsavel")


def _corpo():
    return request.get_json(silent=True) or {}


def _erro_validacao(mensagens):
    campos = {}
    if any("nome" in mensagem.lower() for mensagem in mensagens):
        campos["nome"] = "Informe o nome do aluno."
    return (
        jsonify(
            {
                "erro": mensagens[0] if mensagens else "Dados inválidos.",
                "campos": campos,
            }
        ),
        400,
    )


def _aplicar_validacao(dados):
    (nome, telefone, celular, comercial, responsavel, flag_coordenacao, erros) = (
        validar_aluno(FormJSON(dados))
    )
    return {
        "nome": nome,
        "telefone": telefone,
        "celular": celular,
        "comercial": comercial,
        "responsavel": responsavel,
        "flag_coordenacao": flag_coordenacao,
        "erros": erros,
    }


@alunos_api.route("/alunos")
def listar():
    q = request.args.get("q", "").strip()
    status = request.args.get("status", "").strip()
    consulta = Aluno.query
    if status in STATUS_ALUNO:
        consulta = consulta.filter_by(status=status)
    alunos = consulta.order_by(Aluno.nome).all()
    if q:
        termo = normalizar_busca(q)
        alunos = [
            aluno for aluno in alunos if termo in normalizar_busca(aluno.nome)
        ]
    return jsonify(
        {
            "alunos": [aluno_json(aluno) for aluno in alunos],
            "total": len(alunos),
        }
    )


@alunos_api.route("/alunos/<int:aluno_id>")
def detalhar(aluno_id):
    aluno = db.session.get(Aluno, aluno_id)
    if aluno is None:
        return jsonify({"erro": "Aluno não encontrado."}), 404
    return jsonify({"aluno": aluno_json(aluno)})


@alunos_api.route("/alunos", methods=["POST"])
def criar():
    dados = _corpo()
    validado = _aplicar_validacao(dados)
    if validado["erros"]:
        return _erro_validacao(validado["erros"])

    aluno = Aluno(data_matricula=date.today())
    for campo in CAMPOS:
        setattr(aluno, campo, validado[campo])
    aluno.flag_coordenacao = validado["flag_coordenacao"]
    db.session.add(aluno)
    db.session.commit()

    mensagem = "Aluno salvo."
    resultado_matricula = matricular_em_turma(aluno, dados.get("turma_id"))
    if resultado_matricula is not None:
        turma, total_chamadas = resultado_matricula
        if total_chamadas:
            mensagem = (
                f"Aluno matriculado em '{turma.nome}' com ausência nas "
                f"{total_chamadas} chamada(s) anteriores."
            )
        else:
            mensagem = f"Aluno matriculado em '{turma.nome}'."

    return jsonify({"aluno": aluno_json(aluno), "mensagem": mensagem}), 201


@alunos_api.route("/alunos/<int:aluno_id>", methods=["PATCH"])
def editar(aluno_id):
    aluno = db.session.get(Aluno, aluno_id)
    if aluno is None:
        return jsonify({"erro": "Aluno não encontrado."}), 404

    corpo = _corpo()
    dados = {
        "nome": aluno.nome,
        "telefone": aluno.telefone,
        "celular": aluno.celular,
        "comercial": aluno.comercial,
        "responsavel": aluno.responsavel,
        "flag_coordenacao": bool(aluno.flag_coordenacao),
    }
    for campo in CAMPOS + ("flag_coordenacao",):
        if campo in corpo:
            dados[campo] = corpo[campo]

    validado = _aplicar_validacao(dados)
    if validado["erros"]:
        return _erro_validacao(validado["erros"])

    for campo in CAMPOS:
        setattr(aluno, campo, validado[campo])
    aluno.flag_coordenacao = validado["flag_coordenacao"]
    db.session.commit()

    return jsonify({"aluno": aluno_json(aluno), "mensagem": "Aluno salvo."})


@alunos_api.route("/alunos/<int:aluno_id>", methods=["DELETE"])
def excluir(aluno_id):
    aluno = db.session.get(Aluno, aluno_id)
    if aluno is None:
        return jsonify({"erro": "Aluno não encontrado."}), 404

    nome = aluno.nome
    # O histórico de mensagens é preservado sem o vínculo com o aluno.
    MensagemEnviada.query.filter_by(aluno_id=aluno.id).update(
        {MensagemEnviada.aluno_id: None}
    )
    db.session.delete(aluno)
    db.session.commit()
    return jsonify({"mensagem": f"Aluno '{nome}' removido."})
