"""Relatórios em JSON, reaproveitando serviços e modelos existentes."""
from datetime import date

from flask import Blueprint, Response, jsonify, request

from models import Aluno, Turma
from services.estatisticas import alunos_baixa_frequencia, estatisticas_mensais
from services.pdf_relatorio import gerar_pdf
from services.relatorio import dados_relatorio
from services.relatorios import relatorio_alunos_ausentes, relatorio_frequencia

relatorios_api = Blueprint("api_relatorios", __name__)


def _obter_data(valor, padrao=None):
    """Converte string 'YYYY-MM-DD' em date ou retorna o padrão."""
    if not valor:
        return padrao
    try:
        return date.fromisoformat(valor)
    except (ValueError, TypeError):
        return padrao


def _lista_frequencia():
    turmas = Turma.query.filter_by(ativa=True).order_by(Turma.nome).all()
    resultado = []
    for turma in turmas:
        dados = relatorio_frequencia(turma.id)
        if dados is None:
            continue
        resultado.append(
            {
                "id": turma.id,
                "nome": turma.nome,
                "curso": dados["curso_nome"],
                "frequencia": dados["frequencia"],
                "acima_50pct": dados["acima_50pct"],
                "total_chamadas": dados["total_chamadas"],
                "total_alunos": dados["total_alunos"],
                "total_presencas": dados["total_presencas"],
            }
        )
    return resultado


@relatorios_api.route("/relatorios/frequencia")
def frequencia():
    turma_id = request.args.get("turma_id", type=int)
    if turma_id is None:
        return jsonify(_lista_frequencia())

    resultado = relatorio_frequencia(
        turma_id,
        _obter_data(request.args.get("data_inicio")),
        _obter_data(request.args.get("data_fim")),
    )
    if resultado is None:
        return jsonify({"erro": "Turma não encontrada."}), 404
    return jsonify(resultado)


@relatorios_api.route("/relatorios/turmas")
def turmas_relatorio():
    return jsonify(_lista_frequencia())


@relatorios_api.route("/relatorios/alunos-ausentes")
def alunos_ausentes():
    limite = request.args.get("limite", default=10, type=int)
    return jsonify({"alunos": relatorio_alunos_ausentes(limite)})


@relatorios_api.route("/relatorios/indicadores")
def indicadores():
    return jsonify(
        {
            "alunos_ativos": Aluno.query.filter_by(status="ativo").count(),
            "turmas_ativas": Turma.query.filter_by(ativa=True).count(),
        }
    )


def _ano_mes_padrao():
    hoje = date.today()
    ano = request.args.get("ano", type=int) or hoje.year
    mes = request.args.get("mes", type=int) or hoje.month
    return ano, mes


@relatorios_api.route("/relatorios/mensal")
def mensal():
    ano, mes = _ano_mes_padrao()
    dados = estatisticas_mensais(ano, mes)
    por_turma = [
        {
            "turma_id": item["turma"].id,
            "turma_nome": item["turma"].nome,
            "total": item["total"],
            "frequentes": item["frequentes"],
            "abaixo": item["abaixo"],
            "percentual": item["percentual"],
        }
        for item in dados["por_turma"]
    ]
    return jsonify(
        {
            "ano": ano,
            "mes": mes,
            "total_alunos_com_dados": dados["total_alunos_com_dados"],
            "alunos_frequentes": dados["alunos_frequentes"],
            "alunos_abaixo": dados["alunos_abaixo"],
            "percentual_frequentes": dados["percentual_frequentes"],
            "por_turma": por_turma,
        }
    )


@relatorios_api.route("/relatorios/baixa-frequencia")
def baixa_frequencia():
    ano, mes = _ano_mes_padrao()
    limite = request.args.get("limite", default=50.0, type=float)
    itens = alunos_baixa_frequencia(ano, mes, limite)
    alunos = [
        {
            "id": item["aluno"].id,
            "nome": item["aluno"].nome,
            "responsavel": item["aluno"].responsavel,
            "percentual": item["percentual"],
            "total": item["total"],
            "presentes": item["presentes"],
            "faltas": item["faltas"],
            "turmas": item["turmas"],
            "nivel": item["nivel"],
            "nivel_rotulo": item["nivel_rotulo"],
            "nivel_badge": item["nivel_badge"],
            "telefone": item["telefone"],
            "telefone_rotulo": item["telefone_rotulo"],
            "telefones_aluno": item["telefones_aluno"],
            "telefones_responsavel": item["telefones_responsavel"],
            "wa_link": item["wa_link"],
            "mensagem": item["mensagem"],
        }
        for item in itens
    ]
    return jsonify({"ano": ano, "mes": mes, "alunos": alunos})


@relatorios_api.route("/relatorios/pdf")
def pdf():
    hoje = date.today()
    try:
        ano = int(request.args.get("ano", hoje.year))
        mes = int(request.args.get("mes", hoje.month))
    except (TypeError, ValueError):
        ano, mes = hoje.year, hoje.month

    if not (1 <= mes <= 12):
        mes = hoje.month
    if not (2000 <= ano <= 2100):
        ano = hoje.year

    dados = dados_relatorio(ano, mes)
    conteudo = gerar_pdf(dados)
    nome = f"relatorio_frequencia_{ano}_{mes:02d}.pdf"
    return Response(
        conteudo,
        mimetype="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{nome}"'},
    )
