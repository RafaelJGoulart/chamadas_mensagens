"""Relatórios em JSON, reaproveitando serviços e modelos existentes."""
from datetime import date

from flask import Blueprint, Response, jsonify, request

from models import Aluno, Turma
from services.estatisticas import (
    alunos_baixa_frequencia,
    alunos_contato_por_situacao,
    estatisticas_mensais,
)
from services.mensagens_enviadas import (
    gerar_excel_mensagens,
    listar_mensagens_enviadas,
    mensagem_enviada_json,
    registrar_mensagem_enviada,
)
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
                "total_transferencias": dados.get("total_transferencias", 0),
                "transferencias_pendentes": dados.get(
                    "transferencias_pendentes", 0
                ),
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
            "total_transferencias": dados.get("total_transferencias", 0),
            "transferencias_pendentes": dados.get(
                "transferencias_pendentes", 0
            ),
            "por_turma": por_turma,
        }
    )


def _contato_json(item):
    dados = {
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
    if "situacao" in item:
        dados["situacao"] = item["situacao"]
        dados["situacao_rotulo"] = item["situacao_rotulo"]
        dados["faltas_consecutivas"] = item["faltas_consecutivas"]
    return dados


@relatorios_api.route("/relatorios/baixa-frequencia")
def baixa_frequencia():
    ano, mes = _ano_mes_padrao()
    limite = request.args.get("limite", default=50.0, type=float)
    itens = alunos_baixa_frequencia(ano, mes, limite)
    return jsonify(
        {
            "ano": ano,
            "mes": mes,
            "alunos": [_contato_json(item) for item in itens],
        }
    )


@relatorios_api.route("/relatorios/contato")
def contato():
    """Alunos agrupados pela situação de faltas consecutivas no mês."""
    ano, mes = _ano_mes_padrao()
    itens = alunos_contato_por_situacao(ano, mes)
    return jsonify(
        {
            "ano": ano,
            "mes": mes,
            "alunos": [_contato_json(item) for item in itens],
        }
    )


@relatorios_api.route("/relatorios/mensagens-enviadas", methods=["POST"])
def registrar_mensagem():
    corpo = request.get_json(silent=True) or {}
    try:
        registro, criado = registrar_mensagem_enviada(
            aluno_id=corpo.get("aluno_id"),
            telefone=corpo.get("telefone"),
            mensagem=corpo.get("mensagem"),
            situacao=corpo.get("situacao"),
            rotulo_contato=corpo.get("rotulo_contato"),
            chave_evento=corpo.get("chave_evento"),
        )
    except ValueError as erro:
        return jsonify({"erro": str(erro)}), 400
    return (
        jsonify(
            {
                "registro": mensagem_enviada_json(registro),
                "duplicado": not criado,
                "mensagem": (
                    "Envio registrado no histórico."
                    if criado
                    else "Envio já registrado anteriormente."
                ),
            }
        ),
        201 if criado else 200,
    )


@relatorios_api.route("/relatorios/mensagens-enviadas/excel")
def mensagens_enviadas_excel():
    """Relatório de mensagens enviadas em .xlsx."""
    registros = listar_mensagens_enviadas()
    conteudo = gerar_excel_mensagens(registros)
    nome = f"relatorio_mensagens_enviadas_{date.today().isoformat()}.xlsx"
    return Response(
        conteudo,
        mimetype=(
            "application/vnd.openxmlformats-officedocument."
            "spreadsheetml.sheet"
        ),
        headers={"Content-Disposition": f'attachment; filename="{nome}"'},
    )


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
