"""Importação de planilhas em JSON (substitui todos os dados)."""
import tempfile
from pathlib import Path

from flask import Blueprint, current_app, jsonify, request

from services.importacao_excel import importar

importacao_api = Blueprint("api_importacao", __name__)


def _arquivo_valido(upload):
    return bool(
        upload is not None
        and upload.filename
        and upload.filename.lower().endswith(".xlsx")
    )


@importacao_api.route("/importacao", methods=["POST"])
def processar():
    cadastro = request.files.get("cadastro")
    chamadas = request.files.get("chamadas")

    if not _arquivo_valido(cadastro):
        return jsonify(
            {
                "erro": "Selecione o arquivo de cadastro (Export_F10.xlsx).",
                "campos": {"cadastro": "Arquivo .xlsx obrigatório."},
            }
        ), 400
    if not _arquivo_valido(chamadas):
        return jsonify(
            {
                "erro": (
                    "Selecione o arquivo de chamadas "
                    "(Export_F10 - Chamadas.xlsx)."
                ),
                "campos": {"chamadas": "Arquivo .xlsx obrigatório."},
            }
        ), 400

    pasta = Path(tempfile.mkdtemp(prefix="importacao_"))
    try:
        caminho_cadastro = pasta / "cadastro.xlsx"
        caminho_chamadas = pasta / "chamadas.xlsx"
        cadastro.save(caminho_cadastro)
        chamadas.save(caminho_chamadas)

        resultado = importar(caminho_cadastro, caminho_chamadas)
        return jsonify(
            {
                "resultado": resultado,
                "mensagem": (
                    "Importação concluída: todos os dados antigos foram "
                    "substituídos."
                ),
            }
        )
    except Exception as exc:  # noqa: BLE001 - devolve a causa ao usuário
        current_app.logger.exception("Falha ao importar planilhas")
        return jsonify({"erro": f"Não foi possível importar: {exc}"}), 400
    finally:
        try:
            for arquivo in pasta.iterdir():
                arquivo.unlink(missing_ok=True)
            pasta.rmdir()
        except OSError:
            pass
