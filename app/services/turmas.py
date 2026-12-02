"""Regras de turma compartilhadas pelas rotas Jinja e pela API."""
from datetime import datetime

from extensions import db
from models import Chamada, Curso, Turma
from services.cursos import cursos_ordenados
from services.materias import garantir_materia_neutra
from services.validacao import validar_turma

__all__ = ["cursos_ordenados", "parse_hora", "salvar_turma"]


def parse_hora(valor):
    if not valor:
        return None
    try:
        return datetime.strptime(valor, "%H:%M").time()
    except (TypeError, ValueError):
        return None


def salvar_turma(turma, dados):
    """Cria ou atualiza a turma. Devolve ``(turma, erros)``.

    Em caso de erro devolve ``(None, mensagens)`` e não deixa alterações
    pendentes na sessão. Ao trocar o curso, move as chamadas para a matéria
    "Neutra" do curso novo, como no formulário antigo.
    """
    (
        curso_id,
        nome,
        dia_semana,
        inicio,
        fim,
        ativa,
        erros,
    ) = validar_turma(dados)

    if erros:
        return None, erros

    if db.session.get(Curso, curso_id) is None:
        return None, ["Selecione um curso."]

    if turma is None:
        turma = Turma()
        db.session.add(turma)
        curso_antigo = None
    else:
        curso_antigo = turma.curso_id

    turma.curso_id = curso_id
    turma.nome = nome
    turma.dia_semana = dia_semana
    turma.horario_inicio = parse_hora(inicio)
    turma.horario_fim = parse_hora(fim)
    turma.ativa = ativa

    try:
        db.session.flush()
        if curso_antigo is not None and curso_antigo != curso_id:
            erro = _mover_chamadas_para_neutra(turma.id, curso_id)
            if erro:
                db.session.rollback()
                return None, [erro]
        db.session.commit()
    except Exception:
        db.session.rollback()
        return None, ["Não foi possível salvar a turma."]

    return turma, []


def _mover_chamadas_para_neutra(turma_id, curso_destino_id):
    """Move as chamadas da turma para a "Neutra" do curso de destino.

    Sem isso as chamadas antigas ficariam ligadas a matérias do curso
    anterior e sumiriam da matriz (que só mostra matérias do curso atual).
    Devolve uma mensagem de erro se houver mais de uma chamada na mesma data,
    pois colapsar tudo na Neutra violaria a unicidade turma/data/matéria.
    """
    neutra = garantir_materia_neutra(curso_destino_id)
    duplicadas = (
        db.session.query(Chamada.data)
        .filter(Chamada.turma_id == turma_id)
        .group_by(Chamada.data)
        .having(db.func.count(Chamada.id) > 1)
        .all()
    )
    if duplicadas:
        db.session.rollback()
        datas = ", ".join(
            duplicada[0].strftime("%d/%m/%Y") for duplicada in duplicadas[:5]
        )
        return (
            "Não foi possível trocar o curso: há mais de uma chamada na "
            f"mesma data ({datas}). Mova ou exclua as duplicadas antes."
        )

    Chamada.query.filter_by(turma_id=turma_id).update(
        {"materia_id": neutra.id}
    )
    return None
