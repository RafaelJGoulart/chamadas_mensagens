"""API JSON consumida pelo SPA em React.

Camada fina: as regras de negócio continuam nos services e nas rotas atuais.
Expõe saúde, CSRF, opções e os recursos já migrados para o React.
"""
from datetime import date

from flask import Blueprint, jsonify

from models import DIAS_SEMANA, STATUS_ALUNO
from services.estatisticas import MESES
from services.seguranca import token_csrf

api_bp = Blueprint("api", __name__, url_prefix="/api")

from api.alunos import alunos_api  # noqa: E402
from api.chamadas import chamadas_api  # noqa: E402
from api.cursos import cursos_api  # noqa: E402
from api.importacao import importacao_api  # noqa: E402
from api.materias import materias_api  # noqa: E402
from api.matriculas import matriculas_api  # noqa: E402
from api.relatorios import relatorios_api  # noqa: E402
from api.turmas import turmas_api  # noqa: E402

api_bp.register_blueprint(alunos_api)
api_bp.register_blueprint(chamadas_api)
api_bp.register_blueprint(cursos_api)
api_bp.register_blueprint(importacao_api)
api_bp.register_blueprint(materias_api)
api_bp.register_blueprint(matriculas_api)
api_bp.register_blueprint(relatorios_api)
api_bp.register_blueprint(turmas_api)

VERSAO = "0.1.0"


@api_bp.route("/health")
def health():
    return jsonify({"ok": True, "versao": VERSAO})


@api_bp.route("/csrf")
def csrf():
    """Cria a sessão (cookie same-origin) e devolve o token para o SPA."""
    return jsonify({"csrf_token": token_csrf()})


@api_bp.route("/opcoes")
def opcoes():
    hoje = date.today()
    return jsonify(
        {
            "dias_semana": list(DIAS_SEMANA),
            "meses": [{"valor": i + 1, "nome": nome} for i, nome in enumerate(MESES)],
            "status_aluno": list(STATUS_ALUNO),
            "ano_atual": hoje.year,
            "mes_atual": hoje.month,
        }
    )
