import logging
import os
import secrets
import sys
from pathlib import Path

# Garante que imports irmãos (config, extensions, models...) funcionem
# independente de como o Python foi invocado (instalado vs. portátil/embeddable,
# CWD diferente, PYTHONSAFEPATH, python._pth isolado etc.).
sys.path.insert(0, str(Path(__file__).resolve().parent))

from flask import Flask, jsonify, send_from_directory

from api import api_bp
from config import Config, DATA_DIR
from extensions import db
from migrations import executar_migracoes
import models  # noqa: F401  (registra os modelos no SQLAlchemy)
from security.csrf import validar_csrf

# Build do React (gerado em frontend/ com `npm run build`).
FRONTEND_DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"


def _secret_key_persistente():
    """Chave fixa por instalação, guardada fora do código (data/secret_key)."""
    chave_env = os.environ.get("SISTEMA_SECRET_KEY", "").strip()
    if chave_env:
        return chave_env
    arquivo = DATA_DIR / "secret_key"
    try:
        if arquivo.exists():
            conteudo = arquivo.read_text(encoding="utf-8").strip()
            if conteudo:
                return conteudo
        chave = secrets.token_urlsafe(48)
        arquivo.write_text(chave, encoding="utf-8")
        return chave
    except OSError:
        return "sistema-chamadas-fallback-local"


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)
    app.config["SECRET_KEY"] = _secret_key_persistente()

    db.init_app(app)

    # A interface antiga (Jinja) foi removida: o Flask serve a API JSON em /api
    # e o SPA React em todas as demais rotas.
    app.register_blueprint(api_bp)

    app.before_request(validar_csrf)

    _registrar_spa(app)

    with app.app_context():
        try:
            db.create_all()
        except Exception:
            logging.exception("Falha ao inicializar o banco de dados")
        executar_migracoes()

    return app


def _registrar_spa(app):
    """Serve o build do React na raiz da aplicação.

    Em desenvolvimento o Vite atende / na porta 5173 e repassa /api
    para o Flask; este trecho só entra em ação quando `frontend/dist` existe.
    """

    @app.route("/", defaults={"arquivo": ""})
    @app.route("/<path:arquivo>")
    def spa_inicio(arquivo):
        # Rotas /api desconhecidas devem responder JSON, não o index do SPA.
        if arquivo.startswith("api/"):
            return jsonify({"erro": "Rota não encontrada."}), 404
        if not (FRONTEND_DIST / "index.html").is_file():
            return (
                "Build do React não encontrado. Rode `npm run build` em frontend/.",
                404,
            )
        if arquivo:
            alvo = (FRONTEND_DIST / arquivo).resolve()
            if FRONTEND_DIST.resolve() in alvo.parents and alvo.is_file():
                return send_from_directory(str(FRONTEND_DIST), arquivo)
        # Rotas do React Router (ex.: /turmas) caem no index.
        return send_from_directory(str(FRONTEND_DIST), "index.html")


app = create_app()


if __name__ == "__main__":
    debug = os.environ.get("SISTEMA_DEBUG", "1") == "1"
    app.run(
        host="127.0.0.1",
        port=5000,
        debug=debug,
        use_reloader=False,
    )
