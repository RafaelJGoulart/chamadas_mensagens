"""Regras de curso compartilhadas pelas rotas Jinja e pela API."""
from extensions import db
from models import Curso
from services.materias import garantir_materia_neutra
from services.validacao import validar_nome_curso


def cursos_ordenados():
    return Curso.query.order_by(Curso.nome).all()


def salvar_curso(curso, dados):
    """Cria ou atualiza o curso. Devolve ``(curso, erros)``.

    Todo curso nasce com a matéria "Neutra" (idempotente), usada para
    agrupar chamadas antigas. Em caso de erro devolve ``(None, mensagens)``
    sem deixar alterações pendentes na sessão.
    """
    nome, descricao, erros = validar_nome_curso(dados)
    if erros:
        return None, erros

    if curso is None:
        curso = Curso()
        db.session.add(curso)

    curso.nome = nome
    curso.descricao = descricao or None

    try:
        db.session.flush()
        garantir_materia_neutra(curso.id)
        db.session.commit()
    except Exception:
        db.session.rollback()
        return None, ["Já existe um curso com esse nome."]

    return curso, []
