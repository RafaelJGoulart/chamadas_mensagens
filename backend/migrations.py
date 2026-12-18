"""Migrações idempotentes executadas no startup da aplicação.

Todas as funções preservam dados existentes e podem rodar novamente com
segurança. A criação inicial das tabelas continua sendo feita por
``db.create_all()`` em ``create_app()``.
"""
import logging

from sqlalchemy import text

from extensions import db
from models import Curso, Materia
from services.materias import MATERIAS_PADRAO_INFORMATICA, MATERIA_NEUTRA


def executar_migracoes():
    """Aplica, em ordem, as migrações de compatibilidade do banco local."""
    _garantir_colunas_telefone()
    _migrar_materias()
    _migrar_presencas_transferencia()
    _garantir_backfill_presencas()


def _garantir_colunas_telefone():
    """Migração idempotente: garante celular/comercial em bancos antigos.

    Bancos novos já nascem com as colunas via create_all().
    O número do antigo telefone_responsavel é copiado para celular
    (somente onde celular estiver vazio) para não perder contato.
    """
    try:
        with db.engine.begin() as conn:
            colunas = {
                linha[1]
                for linha in conn.exec_driver_sql("PRAGMA table_info(alunos)")
            }
            if "celular" not in colunas:
                conn.exec_driver_sql(
                    "ALTER TABLE alunos ADD COLUMN celular VARCHAR(30)"
                )
            if "comercial" not in colunas:
                conn.exec_driver_sql(
                    "ALTER TABLE alunos ADD COLUMN comercial VARCHAR(30)"
                )
            if "telefone_responsavel" in colunas:
                conn.exec_driver_sql(
                    "UPDATE alunos SET celular = telefone_responsavel "
                    "WHERE (celular IS NULL OR celular = '') "
                    "AND telefone_responsavel IS NOT NULL "
                    "AND telefone_responsavel != ''"
                )
    except Exception:
        logging.exception("Falha na migração das colunas de telefone")


def _migrar_materias():
    """Adiciona o conceito de matéria ao banco existente (idempotente).

    - Cria a coluna materia_id em chamadas (bancos antigos).
    - Cria o índice por data (buscas mensais).
    - Cria a matéria "Neutra" por curso e associa as chamadas sem matéria.
    - Faz o seed das matérias padrão do curso de Informática.
    """
    try:
        with db.engine.begin() as conn:
            colunas = {
                linha[1]
                for linha in conn.exec_driver_sql("PRAGMA table_info(chamadas)")
            }
            if "materia_id" not in colunas:
                conn.exec_driver_sql(
                    "ALTER TABLE chamadas ADD COLUMN materia_id INTEGER"
                )
            conn.exec_driver_sql(
                "CREATE INDEX IF NOT EXISTS ix_chamadas_data ON chamadas (data)"
            )
    except Exception:
        logging.exception("Falha na migração das colunas de chamadas")
        return

    try:
        cursos = Curso.query.order_by(Curso.nome).all()
        curso_informatica = next(
            (c for c in cursos if c.nome == "Informatica"), None
        )
        for curso in cursos:
            neutra = (
                Materia.query.filter_by(curso_id=curso.id, nome=MATERIA_NEUTRA)
                .first()
            )
            if neutra is None:
                neutra = Materia(curso_id=curso.id, nome=MATERIA_NEUTRA)
                db.session.add(neutra)
                db.session.flush()
            # Mesma conexão da sessão (o SQLite bloqueia escritor concorrente).
            db.session.execute(
                text(
                    "UPDATE chamadas SET materia_id = :mid "
                    "WHERE materia_id IS NULL "
                    "AND turma_id IN (SELECT id FROM turmas WHERE curso_id = :cid)"
                ),
                {"mid": neutra.id, "cid": curso.id},
            )
        # Matérias padrão SÓ no curso "Informatica" (os demais cursos nascem
        # só com a "Neutra"; o professor gerencia as matérias de cada um).
        if curso_informatica is not None:
            for nome in MATERIAS_PADRAO_INFORMATICA:
                existe = Materia.query.filter_by(
                    curso_id=curso_informatica.id, nome=nome
                ).first()
                if existe is None:
                    db.session.add(
                        Materia(curso_id=curso_informatica.id, nome=nome)
                    )
        db.session.commit()
    except Exception:
        db.session.rollback()
        logging.exception("Falha ao popular as matérias")


def _migrar_presencas_transferencia():
    """Migração idempotente: estado transferencia + reposicao_pendente.

    O SQLite não permite alterar um CHECK existente, então a tabela
    ``presencas`` é reconstruída com a mesma estrutura, copiando todos os
    registros (inclusive ids e observações) e mantendo os estados antigos.
    Bancos novos já nascem com o schema atual e não passam pela cópia.
    """
    try:
        with db.engine.begin() as conn:
            colunas = {
                linha[1]
                for linha in conn.exec_driver_sql("PRAGMA table_info(presencas)")
            }
            if not colunas:
                return
            sql_atual = (
                conn.exec_driver_sql(
                    "SELECT sql FROM sqlite_master "
                    "WHERE type = 'table' AND name = 'presencas'"
                ).scalar()
                or ""
            )
            if (
                "reposicao_pendente" in colunas
                and "transferencia" in sql_atual
                and "ck_presenca_reposicao_pendente" in sql_atual
            ):
                return

            conn.exec_driver_sql("DROP TABLE IF EXISTS presencas_nova")
            conn.exec_driver_sql(
                """
                CREATE TABLE presencas_nova (
                    id INTEGER NOT NULL,
                    chamada_id INTEGER NOT NULL,
                    aluno_id INTEGER NOT NULL,
                    estado VARCHAR(15) NOT NULL,
                    reposicao_pendente BOOLEAN NOT NULL DEFAULT 0,
                    observacao TEXT,
                    PRIMARY KEY (id),
                    CONSTRAINT uq_presenca_chamada_aluno
                        UNIQUE (chamada_id, aluno_id),
                    CONSTRAINT ck_presenca_estado CHECK (
                        estado IN (
                            'ausente', 'frequente',
                            'reposicao', 'transferencia'
                        )
                    ),
                    CONSTRAINT ck_presenca_reposicao_pendente CHECK (
                        reposicao_pendente IN (0, 1) AND (
                            estado = 'transferencia'
                            OR reposicao_pendente = 0
                        )
                    ),
                    FOREIGN KEY(chamada_id) REFERENCES chamadas (id),
                    FOREIGN KEY(aluno_id) REFERENCES alunos (id)
                )
                """
            )
            conn.exec_driver_sql(
                "INSERT INTO presencas_nova "
                "(id, chamada_id, aluno_id, estado, "
                "reposicao_pendente, observacao) "
                "SELECT id, chamada_id, aluno_id, estado, 0, observacao "
                "FROM presencas"
            )
            conn.exec_driver_sql("DROP TABLE presencas")
            conn.exec_driver_sql(
                "ALTER TABLE presencas_nova RENAME TO presencas"
            )
    except Exception:
        logging.exception("Falha na migração de transferência de presenças")


def _garantir_backfill_presencas():
    """Preenche ausência de alunos ativos em chamadas antigas (uma vez).

    Antes esse preenchimento acontecia dentro do GET da matriz; agora é feito
    aqui (e no cadastro de matrícula), mantendo o banco íntegro sem efeito
    colateral em leitura.
    """
    try:
        db.session.execute(
            text(
                "INSERT OR IGNORE INTO presencas (chamada_id, aluno_id, estado) "
                "SELECT c.id, m.aluno_id, 'ausente' "
                "FROM chamadas c "
                "JOIN matriculas m ON m.turma_id = c.turma_id AND m.ativa = 1 "
                "JOIN alunos a ON a.id = m.aluno_id AND a.status = 'ativo'"
            )
        )
        db.session.commit()
    except Exception:
        db.session.rollback()
        logging.exception("Falha no backfill de presenças")
