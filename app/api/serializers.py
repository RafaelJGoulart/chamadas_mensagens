"""Serializadores explícitos da API (não expõem o modelo inteiro)."""


def _hora(valor):
    return valor.strftime("%H:%M") if valor else None


def aluno_json(aluno):
    return {
        "id": aluno.id,
        "nome": aluno.nome,
        "telefone": aluno.telefone,
        "celular": aluno.celular,
        "comercial": aluno.comercial,
        "responsavel": aluno.responsavel,
        "status": aluno.status,
        "flag_coordenacao": bool(aluno.flag_coordenacao),
        "data_matricula": aluno.data_matricula.isoformat()
        if aluno.data_matricula
        else None,
    }


def curso_json(curso):
    return {
        "id": curso.id,
        "nome": curso.nome,
        "descricao": curso.descricao,
        "turmas": curso.turmas.count(),
    }


def turma_json(turma):
    return {
        "id": turma.id,
        "nome": turma.nome,
        "dia_semana": turma.dia_semana,
        "horario_inicio": _hora(turma.horario_inicio),
        "horario_fim": _hora(turma.horario_fim),
        "ativa": bool(turma.ativa),
        "alunos": turma.matriculas.count(),
        "curso": curso_json(turma.curso) if turma.curso else None,
    }
