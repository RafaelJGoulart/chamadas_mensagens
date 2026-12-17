from models.curso import Curso
from models.materia import Materia
from models.turma import Turma, DIAS_SEMANA
from models.aluno import Aluno, STATUS_ALUNO
from models.matricula import Matricula
from models.chamada import Chamada
from models.presenca import (
    Presenca,
    ESTADOS_PRESENCA,
    AUSENTE,
    FREQUENTE,
    REPOSICAO,
    TRANSFERENCIA,
)
from models.contato import Contato
from models.mensagem_enviada import MensagemEnviada

__all__ = [
    "Curso",
    "Materia",
    "Turma",
    "DIAS_SEMANA",
    "Aluno",
    "STATUS_ALUNO",
    "Matricula",
    "Chamada",
    "Presenca",
    "ESTADOS_PRESENCA",
    "AUSENTE",
    "FREQUENTE",
    "REPOSICAO",
    "TRANSFERENCIA",
    "Contato",
    "MensagemEnviada",
]