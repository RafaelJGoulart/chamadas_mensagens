# -*- coding: utf-8 -*-
"""Importa os arquivos de exportação (planilhas de cadastro e de chamadas)
para o banco do Prisma, substituindo todos os dados atuais.

Uso:
    python infrastructure/scripts/importar_excel.py
    python infrastructure/scripts/importar_excel.py caminho_cadastro.xlsx caminho_chamadas.xlsx

A lógica agora vive em backend/services/importacao_excel.py e também está
disponível pela tela Importação do sistema (rota /importacao).
O script apaga TODAS as tabelas (com backup prévio em backups/) e importa:
- Um curso "Informatica" e as turmas dos export (nome = codigo da coluna Turma);
- Todos os alunos (unicos por nome), com responsavel e ate 3 telefones;
- Uma matricula por aluno/turma (ativa so quando o Status Contrato e 'Ativo');
- As chamadas e presencas do mes (datas unicas, 1 = frequente, 0 = ausente).
"""
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(RAIZ / "backend"))

from app import create_app  # noqa: E402
from services.importacao_excel import importar  # noqa: E402

CADASTRO = RAIZ / "Export_Alunos.xlsx"
CHAMADAS = RAIZ / "Export_Chamadas.xlsx"


def principal():
    cadastro = Path(sys.argv[1]).expanduser() if len(sys.argv) > 1 else CADASTRO
    chamadas = Path(sys.argv[2]).expanduser() if len(sys.argv) > 2 else CHAMADAS

    if not cadastro.exists():
        sys.exit(f"Arquivo não encontrado: {cadastro}")
    if not chamadas.exists():
        sys.exit(f"Arquivo não encontrado: {chamadas}")

    app = create_app()
    with app.app_context():
        resumo = importar(cadastro, chamadas)

    print(f"turmas: {resumo['turmas']}")
    print(
        f"alunos unicos: {resumo['alunos']} "
        f"(ativos: {resumo['alunos_ativos']})"
    )
    print(f"matriculas: {resumo['matriculas']}")
    print(f"chamadas: {resumo['chamadas']}")
    print(f"presencas: {resumo['presencas']}")
    if resumo["backup"]:
        print(f"backup do banco anterior: backups/{resumo['backup']}")
    print("Importacao concluida.")


if __name__ == "__main__":
    principal()