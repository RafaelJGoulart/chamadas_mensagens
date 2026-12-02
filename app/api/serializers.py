"""Serializadores explícitos da API (não expõem o modelo inteiro)."""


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


def turma_opcao_json(turma):
    return {
        "id": turma.id,
        "nome": turma.nome,
        "dia_semana": turma.dia_semana,
        "horario_inicio": turma.horario_inicio,
        "horario_fim": turma.horario_fim,
        "ativa": bool(turma.ativa),
        "curso": {"id": turma.curso.id, "nome": turma.curso.nome}
        if turma.curso
        else None,
    }
