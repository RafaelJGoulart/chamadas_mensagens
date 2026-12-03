"""Relatórios de frequência e presença."""
from extensions import db
from models import (
    AUSENTE,
    Chamada,
    FREQUENTE,
    Matricula,
    Presenca,
    REPOSICAO,
    Turma,
)
from services.estatisticas import alunos_mais_ausentes


def relatorio_frequencia(turma_id, data_inicio=None, data_fim=None):
    """Relatório de frequência de uma turma.

    Devolve ``None`` quando a turma não existe. A frequência é
    ``(frequente + reposição) / total de presenças`` em percentual.
    """
    turma = db.session.get(Turma, turma_id)
    if turma is None:
        return None

    consulta = Chamada.query.filter_by(turma_id=turma_id)
    if data_inicio:
        consulta = consulta.filter(Chamada.data >= data_inicio)
    if data_fim:
        consulta = consulta.filter(Chamada.data <= data_fim)
    chamadas = consulta.all()

    total_alunos = Matricula.query.filter_by(
        turma_id=turma_id, ativa=True
    ).count()

    por_estado = {FREQUENTE: 0, AUSENTE: 0, REPOSICAO: 0}
    for chamada in chamadas:
        for presenca in Presenca.query.filter_by(chamada_id=chamada.id):
            if presenca.estado in por_estado:
                por_estado[presenca.estado] += 1

    total_presencas = sum(por_estado.values())
    if total_presencas:
        freq = (
            (por_estado[FREQUENTE] + por_estado[REPOSICAO])
            / total_presencas
            * 100
        )
    else:
        freq = 0.0

    return {
        "turma_nome": turma.nome,
        "curso_nome": turma.curso.nome if turma.curso else "—",
        "periodo": {
            "inicio": str(data_inicio) if data_inicio else "—",
            "fim": str(data_fim) if data_fim else "—",
        },
        "total_chamadas": len(chamadas),
        "total_alunos": total_alunos,
        "total_presencas": total_presencas,
        "frequencia": round(freq, 1),
        "por_estado": por_estado,
        "acima_50pct": freq >= 50.0,
    }


def relatorio_alunos_ausentes(limit=10):
    """Alunos ativos com mais ausências registradas."""
    return alunos_mais_ausentes(limit)
