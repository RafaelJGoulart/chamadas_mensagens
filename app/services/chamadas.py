"""Regras de chamada compartilhadas pela API."""
from datetime import date

from extensions import db
from models import (
    AUSENTE,
    ESTADOS_PRESENCA,
    Chamada,
    FREQUENTE,
    Materia,
    Matricula,
    Presenca,
    REPOSICAO,
    TRANSFERENCIA,
    Turma,
)
from services.frequencia import percentual_frequencia_totais
from services.materias import MATERIA_NEUTRA, ordenar_materias


def chamadas_da_turma(turma_id):
    """Todas as chamadas de uma turma, ordenadas por data."""
    return (
        Chamada.query.filter_by(turma_id=turma_id)
        .order_by(Chamada.data)
        .all()
    )


def alunos_ativos_da_turma(turma_id):
    """Alunos ativos com matrícula ativa na turma, em ordem alfabética."""
    from models import Aluno

    return (
        Aluno.query.join(Matricula, Matricula.aluno_id == Aluno.id)
        .filter(
            Matricula.turma_id == turma_id,
            Matricula.ativa.is_(True),
            Aluno.status == "ativo",
        )
        .order_by(Aluno.nome)
        .all()
    )


def materia_mais_recente(turma, materias):
    """Matéria padrão: a da última chamada ou a Neutra/primeira."""
    if not materias:
        return None
    ultima = (
        Chamada.query.filter_by(turma_id=turma.id)
        .order_by(Chamada.data.desc(), Chamada.id.desc())
        .first()
    )
    if ultima is not None and ultima.materia_id is not None:
        for materia in materias:
            if materia.id == ultima.materia_id:
                return materia
    for materia in materias:
        if materia.nome.lower() == MATERIA_NEUTRA.lower():
            return materia
    return materias[0]


def matriz_da_turma(turma, materia_id=None):
    """Monta a matriz de presenças de uma turma (alunos × chamadas).

    Devolve ``(materia_atual, chamadas, linhas)``. A frequência usa a mesma
    regra do restante do sistema: ``(frequente + reposição) / total``,
    ignorando as transferências (que não são presença nem falta).
    """
    materias = ordenar_materias(
        Materia.query.filter_by(curso_id=turma.curso_id).all()
    )

    materia_atual = None
    if materias:
        if materia_id is None:
            materia_atual = materia_mais_recente(turma, materias)
        else:
            materia_atual = next(
                (m for m in materias if m.id == materia_id), None
            )
            if materia_atual is None:
                materia_atual = materia_mais_recente(turma, materias)

    filtro = Chamada.query.filter_by(turma_id=turma.id)
    if materia_atual is not None:
        filtro = filtro.filter_by(materia_id=materia_atual.id)
    chamadas = (
        filtro.order_by(Chamada.data.asc(), Chamada.id.asc())
        .options(db.selectinload(Chamada.presencas))
        .all()
    )

    alunos = alunos_ativos_da_turma(turma.id)
    presencas_por_chamada = {
        chamada.id: {presenca.aluno_id: presenca for presenca in chamada.presencas}
        for chamada in chamadas
    }

    linhas = []
    for aluno in alunos:
        estados = []
        reposicoes_pendentes = []
        presentes = 0
        total = 0
        for chamada in chamadas:
            presenca = presencas_por_chamada[chamada.id].get(aluno.id)
            estado = presenca.estado if presenca is not None else AUSENTE
            estados.append(estado)
            reposicoes_pendentes.append(
                bool(
                    presenca is not None
                    and estado == TRANSFERENCIA
                    and presenca.reposicao_pendente
                )
            )
            if presenca is not None and estado != TRANSFERENCIA:
                total += 1
                if estado in (FREQUENTE, REPOSICAO):
                    presentes += 1
        linhas.append(
            {
                "aluno": {
                    "id": aluno.id,
                    "nome": aluno.nome,
                    "flag_coordenacao": bool(aluno.flag_coordenacao),
                },
                "estados": estados,
                "reposicoes_pendentes": reposicoes_pendentes,
                "total": total,
                "percentual": percentual_frequencia_totais(total, presentes),
            }
        )

    return materia_atual, chamadas, linhas


NOTA_ORIGEM_TRANSFERENCIA = "Origem: transferência."
NOTA_REPOSICAO_TRANSFERIDA = "Reposição de conteúdo transferido."


def _preservar_origem_transferencia(presenca, novo_estado):
    """Anota no histórico da presença que ela veio de uma transferência.

    Usa a coluna ``observacao`` já existente, sem sobrescrever anotações
    anteriores nem duplicar as mesmas notas. A alteração afeta somente esta
    presença (não toca registros de outras chamadas).
    """
    notas = [NOTA_ORIGEM_TRANSFERENCIA]
    if novo_estado == REPOSICAO:
        notas.append(NOTA_REPOSICAO_TRANSFERIDA)
    atual = (presenca.observacao or "").strip()
    for nota in notas:
        if nota not in atual:
            atual = f"{atual} {nota}".strip() if atual else nota
    presenca.observacao = atual


def registrar_presenca(
    chamada_id, aluno_id, estado, reposicao_pendente=False
):
    """Atualiza (ou cria) a presença de um aluno em uma chamada.

    Devolve a presença ou ``None`` se a chamada/aluno não existirem.
    ``reposicao_pendente`` só é aceito no estado ``transferencia``; nos
    demais estados a situação da reposição é sempre dispensada/inexistente.
    Ao sair de ``transferencia``, a origem é preservada em ``observacao``.
    """
    from models import Aluno, ESTADOS_PRESENCA

    if estado not in ESTADOS_PRESENCA:
        raise ValueError("Estado de presença inválido.")
    if estado != TRANSFERENCIA and reposicao_pendente:
        raise ValueError(
            "A situação da reposição só se aplica à transferência."
        )
    pendente = bool(reposicao_pendente) if estado == TRANSFERENCIA else False

    chamada = db.session.get(Chamada, chamada_id)
    aluno = db.session.get(Aluno, aluno_id)
    if chamada is None or aluno is None:
        return None

    presenca = Presenca.query.filter_by(
        chamada_id=chamada.id, aluno_id=aluno.id
    ).first()
    if presenca is None:
        presenca = Presenca(
            chamada_id=chamada.id,
            aluno_id=aluno.id,
            estado=estado,
            reposicao_pendente=pendente,
        )
        db.session.add(presenca)
    else:
        if presenca.estado == TRANSFERENCIA and estado != TRANSFERENCIA:
            _preservar_origem_transferencia(presenca, estado)
        presenca.estado = estado
        presenca.reposicao_pendente = pendente
    db.session.commit()
    return presenca


def mover_chamada(chamada, materia):
    """Move a chamada para outra matéria do mesmo curso.

    Devolve ``(ok, mensagem)``. Recusa conflito de turma/data/matéria.
    """
    turma = db.session.get(Turma, chamada.turma_id)
    if turma is None or materia.curso_id != turma.curso_id:
        return False, "Matéria inválida."

    conflito = Chamada.query.filter_by(
        turma_id=chamada.turma_id,
        data=chamada.data,
        materia_id=materia.id,
    ).first()
    if conflito is not None and conflito.id != chamada.id:
        return False, "Já existe uma chamada nessa matéria/data."

    chamada.materia_id = materia.id
    db.session.commit()
    return True, materia.nome


def _inteiro(valor):
    try:
        return int(valor)
    except (TypeError, ValueError):
        return None


def _estados_iniciais(dados, alunos_matriculados):
    """Valida a lista opcional ``presencas`` enviada ao criar a chamada.

    Devolve ``(estados_por_aluno, erros)``. Cada aluno ausente da lista nasce
    como ``ausente``; os demais usam o estado informado.
    """
    informadas = dados.get("presencas")
    if informadas is None:
        return {}, []
    if not isinstance(informadas, list):
        return None, ["Lista de presenças inválida."]

    estados = {}
    for item in informadas:
        if not isinstance(item, dict):
            return None, ["Lista de presenças inválida."]
        aluno_id = _inteiro(item.get("aluno_id"))
        if aluno_id is None:
            return None, ["Aluno inválido nas presenças."]
        estado = item.get("estado", "")
        if estado not in ESTADOS_PRESENCA:
            return None, ["Estado de presença inválido."]
        pendente = item.get("reposicao_pendente", False)
        if isinstance(pendente, bool):
            pass
        elif pendente in (0, 1):
            pendente = bool(pendente)
        else:
            return None, ["Situação da reposição inválida."]
        if estado != TRANSFERENCIA and pendente:
            return None, [
                "A situação da reposição só se aplica à transferência."
            ]
        if aluno_id not in alunos_matriculados:
            return None, [
                "Há aluno não matriculado ativamente nesta turma."
            ]
        estados[aluno_id] = (
            estado,
            bool(pendente) if estado == TRANSFERENCIA else False,
        )
    return estados, []


def salvar_chamada(chamada, dados):
    """Cria ou atualiza uma chamada.

    Devolve ``(chamada, erros)``. Em caso de erro devolve ``(None, mensagens)``
    e não deixa alterações pendentes na sessão.

    Ao criar, gera presença ``ausente`` para cada aluno ativo matriculado,
    mantendo a matriz de presença consistente. A criação aceita a lista
    opcional ``presencas`` (``aluno_id``, ``estado``, ``reposicao_pendente``)
    para lançar os estados marcados na própria matriz.
    """
    turma_id = _inteiro(dados.get("turma_id"))
    turma = db.session.get(Turma, turma_id) if turma_id else None
    if turma is None:
        return None, ["Selecione uma turma."]

    materia_id = _inteiro(dados.get("materia_id"))
    materia = db.session.get(Materia, materia_id) if materia_id else None
    if materia is None:
        return None, ["Selecione uma matéria."]
    if materia.curso_id != turma.curso_id:
        return None, ["A matéria não pertence ao curso da turma."]

    data_str = dados.get("data", "")
    if not data_str:
        return None, ["Informe a data da chamada."]
    try:
        data_chamada = date.fromisoformat(str(data_str))
    except ValueError:
        return None, ["Data inválida. Use o formato AAAA-MM-DD."]

    existente = Chamada.query.filter_by(
        turma_id=turma.id, data=data_chamada, materia_id=materia.id
    )
    if chamada is not None:
        existente = existente.filter(Chamada.id != chamada.id)
    if existente.first() is not None:
        return None, ["Já existe chamada desta matéria nessa data."]

    criando = chamada is None
    matriculas = []
    estados_iniciais = {}
    if criando:
        matriculas = Matricula.query.filter_by(
            turma_id=turma.id, ativa=True
        ).all()
        estados_iniciais, erros_presencas = _estados_iniciais(
            dados, {matricula.aluno_id for matricula in matriculas}
        )
        if erros_presencas:
            return None, erros_presencas

    if criando:
        chamada = Chamada()

    chamada.turma_id = turma.id
    chamada.materia_id = materia.id
    chamada.data = data_chamada
    chamada.conteudo = dados.get("conteudo") or ""
    chamada.observacao = dados.get("observacao") or ""

    try:
        if criando:
            db.session.add(chamada)
            db.session.flush()

            for matricula in matriculas:
                estado, pendente = estados_iniciais.get(
                    matricula.aluno_id, (AUSENTE, False)
                )
                db.session.add(
                    Presenca(
                        chamada_id=chamada.id,
                        aluno_id=matricula.aluno_id,
                        estado=estado,
                        reposicao_pendente=pendente,
                    )
                )
        db.session.commit()
    except Exception:
        db.session.rollback()
        return None, ["Não foi possível salvar a chamada."]

    return chamada, []
