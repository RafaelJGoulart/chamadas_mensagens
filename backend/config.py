import os
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parent.parent

DATA_DIR = BASE_DIR / "data"
BACKUPS_DIR = BASE_DIR / "backups"
LOGS_DIR = BASE_DIR / "logs"

DATA_DIR.mkdir(exist_ok=True)
BACKUPS_DIR.mkdir(exist_ok=True)
LOGS_DIR.mkdir(exist_ok=True)

# Caminho do banco: por padrão data/sistema.db. A variável opcional
# SISTEMA_DATABASE_PATH permite isolar outra base (testes ou futuras
# instâncias multiusuário) sem alterar o padrão local.
_caminho_env = os.environ.get("SISTEMA_DATABASE_PATH", "").strip()
if _caminho_env:
    _caminho_banco = Path(_caminho_env).expanduser()
    if not _caminho_banco.is_absolute():
        _caminho_banco = (BASE_DIR / _caminho_banco).resolve()
    DATABASE_PATH = _caminho_banco
else:
    DATABASE_PATH = DATA_DIR / "sistema.db"


class Config:
    SECRET_KEY = "sistema-chamadas-chave-local"
    SQLALCHEMY_DATABASE_URI = f"sqlite:///{DATABASE_PATH}"
    SQLALCHEMY_TRACK_MODIFICATIONS = False
