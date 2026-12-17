"""Regras de curso compartilhadas pela API JSON."""
from extensions import db
from models import Curso, Materia
from services.materias import garantir_materia_neutra
from services.validacao import normalizar_texto, validar_nome_curso


def cursos_ordenados():
    return Curso.query.order_by(Curso.nome).all()


def _preparar_materias(curso, materias):
    """Valida a lista final de matérias de um curso existente.

    Devolve ``(itens, excluir, erros)``. ``itens`` traz ``(id, nome)`` — com
    ``id`` nulo para matérias novas — e ``excluir`` as matérias atuais que
    saíram da lista. A exclusão de matéria com chamadas é recusada.
    """
    if not isinstance(materias, list):
        return None, None, ["Lista de matérias inválida."]

    atuais = {
        materia.id: materia
        for materia in Materia.query.filter_by(curso_id=curso.id).all()
    }
    itens = []
    vistos_nomes = set()
    vistos_ids = set()
    for item in materias:
        if not isinstance(item, dict):
            return None, None, ["Lista de matérias inválida."]
        nome = normalizar_texto(item.get("nome", ""))
        if not nome:
            return None, None, ["Informe o nome da matéria."]
        chave = nome.lower()
        if chave in vistos_nomes:
            return None, None, [
                "Já existe uma matéria com esse nome neste curso."
            ]
        vistos_nomes.add(chave)

        materia_id = item.get("id")
        if materia_id not in (None, ""):
            try:
                materia_id = int(materia_id)
            except (TypeError, ValueError):
                return None, None, ["Matéria inválida."]
            if materia_id not in atuais:
                return None, None, ["Matéria não encontrada neste curso."]
            vistos_ids.add(materia_id)
        else:
            materia_id = None
        itens.append((materia_id, nome))

    excluir = [
        materia
        for materia_id, materia in atuais.items()
        if materia_id not in vistos_ids
    ]
    total_final = len(atuais) - len(excluir) + sum(
        1 for materia_id, _ in itens if materia_id is None
    )
    if total_final == 0:
        return None, None, ["Mantenha ao menos uma matéria no curso."]
    for materia in excluir:
        if materia.chamadas.count():
            return None, None, [
                f"Não é possível excluir '{materia.nome}': há chamadas "
                "lançadas nessa matéria. Mova as aulas para outra matéria "
                "antes."
            ]
    return itens, excluir, []


def salvar_curso(curso, dados, materias=None):
    """Cria ou atualiza o curso. Devolve ``(curso, erros)``.

    Todo curso nasce com a matéria "Neutra" (idempotente), usada para
    agrupar chamadas antigas. Quando ``materias`` é informado em uma edição,
    a lista enviada substitui as matérias do curso na mesma transação do
    nome e da descrição. Em caso de erro devolve ``(None, mensagens)``
    sem deixar alterações pendentes na sessão.
    """
    nome, descricao, erros = validar_nome_curso(dados)
    if erros:
        return None, erros

    itens_materias = None
    excluir_materias = []
    if materias is not None and curso is not None:
        itens_materias, excluir_materias, erros = _preparar_materias(
            curso, materias
        )
        if erros:
            return None, erros

    criando = curso is None
    if criando:
        curso = Curso()
        db.session.add(curso)

    curso.nome = nome
    curso.descricao = descricao or None

    try:
        db.session.flush()
        if criando or itens_materias is None:
            garantir_materia_neutra(curso.id)
        if itens_materias is not None:
            for materia in excluir_materias:
                db.session.delete(materia)
            db.session.flush()
            for materia_id, nome_materia in itens_materias:
                if materia_id is None:
                    db.session.add(
                        Materia(curso_id=curso.id, nome=nome_materia)
                    )
                else:
                    materia = db.session.get(Materia, materia_id)
                    if materia is not None and materia.nome != nome_materia:
                        materia.nome = nome_materia
        db.session.commit()
    except Exception:
        db.session.rollback()
        return None, ["Já existe um curso com esse nome."]

    return curso, []
