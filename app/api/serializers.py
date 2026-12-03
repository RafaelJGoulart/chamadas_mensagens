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


def matricula_json(matricula):
    return {
        "id": matricula.id,
        "aluno_id": matricula.aluno_id,
        "turma_id": matricula.turma_id,
        "ativa": bool(matricula.ativa),
        "aluno_nome": matricula.aluno.nome if matricula.aluno else "",
        "turma_nome": matricula.turma.nome if matricula.turma else "",
    }


def materia_json(materia):
    return {
        "id": materia.id,
        "nome": materia.nome,
        "curso_id": materia.curso_id,
    }


def chamada_json(chamada):
    return {
        "id": chamada.id,
        "data": chamada.data.isoformat() if chamada.data else None,
        "turma_id": chamada.turma_id,
        "turma_nome": chamada.turma.nome if chamada.turma else "",
        "materia_id": chamada.materia_id,
        "materia_nome": chamada.materia.nome if chamada.materia else "",
        "conteudo": chamada.conteudo or "",
        "observacao": chamada.observacao or "",
        "total_presencas": len(chamada.presencas),
    }
