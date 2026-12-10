"""Regras de matrícula compartilhadas pela API JSON."""
from extensions import db
from models import Aluno, Matricula, Turma


def matricular_aluno(aluno_id, turma_id, ativa=True):
    """Cria ou atualiza uma matrícula.

    Devolve ``(matricula, erros)``.
    Em caso de erro devolve ``(None, mensagens)``.
    """
    aluno = db.session.get(Aluno, aluno_id)
    turma = db.session.get(Turma, turma_id)

    if aluno is None:
        return None, ["Aluno inexistente."]
    if turma is None:
        return None, ["Turma inexistente."]
    if not turma.ativa:
        return None, ["Turma inativa."]

    matricula = Matricula.query.filter_by(
        aluno_id=aluno_id, turma_id=turma_id
    ).first()
    if matricula is None:
        matricula = Matricula(
            aluno_id=aluno_id, turma_id=turma_id, ativa=ativa
        )
        db.session.add(matricula)
    else:
        matricula.ativa = ativa

    try:
        db.session.flush()
        db.session.commit()
    except Exception:
        db.session.rollback()
        return None, ["Não foi possível salvar a matrícula."]

    return matricula, []
