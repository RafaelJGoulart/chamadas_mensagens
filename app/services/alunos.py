"""Serviços de aluno compartilhados pelas rotas Jinja e pela API."""
from datetime import date

from extensions import db
from models import AUSENTE, Chamada, Matricula, Presenca, Turma


def turmas_ativas():
    return Turma.query.filter_by(ativa=True).order_by(Turma.nome).all()


def matricular_em_turma(aluno, turma_id):
    """Matricula o aluno e lança ausência nas chamadas já existentes.

    Devolve ``(turma, quantidade_de_chamadas)`` ou ``None`` quando a turma
    não existe/não está ativa. Faz commit antes de retornar.
    """
    try:
        identificador = int(turma_id or 0)
    except (TypeError, ValueError):
        return None

    turma = db.session.get(Turma, identificador)
    if turma is None or not turma.ativa:
        return None

    db.session.add(
        Matricula(
            aluno_id=aluno.id,
            turma_id=turma.id,
            data_inicio=date.today(),
            ativa=True,
        )
    )
    chamadas = Chamada.query.filter_by(turma_id=turma.id).all()
    for chamada in chamadas:
        db.session.add(
            Presenca(
                chamada_id=chamada.id,
                aluno_id=aluno.id,
                estado=AUSENTE,
            )
        )
    db.session.commit()
    return turma, len(chamadas)
