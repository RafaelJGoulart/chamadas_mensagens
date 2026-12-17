from sqlalchemy import text

from extensions import db


ESTADOS_PRESENCA = (
    "ausente",
    "frequente",
    "reposicao",
    "transferencia",
)

AUSENTE = "ausente"
FREQUENTE = "frequente"
REPOSICAO = "reposicao"
TRANSFERENCIA = "transferencia"


class Presenca(db.Model):
    __tablename__ = "presencas"
    __table_args__ = (
        db.UniqueConstraint(
            "chamada_id",
            "aluno_id",
            name="uq_presenca_chamada_aluno",
        ),
        db.CheckConstraint(
            f"estado IN {ESTADOS_PRESENCA}",
            name="ck_presenca_estado",
        ),
        # A situação da reposição só se aplica à transferência:
        # 0 = dispensada, 1 = pendente. Nas demais presenças fica sempre 0.
        db.CheckConstraint(
            "reposicao_pendente IN (0, 1) AND "
            "(estado = 'transferencia' OR reposicao_pendente = 0)",
            name="ck_presenca_reposicao_pendente",
        ),
    )

    id = db.Column(db.Integer, primary_key=True)
    chamada_id = db.Column(
        db.Integer,
        db.ForeignKey("chamadas.id"),
        nullable=False,
    )
    aluno_id = db.Column(
        db.Integer,
        db.ForeignKey("alunos.id"),
        nullable=False,
    )
    estado = db.Column(db.String(15), nullable=False)
    reposicao_pendente = db.Column(
        db.Boolean,
        nullable=False,
        default=False,
        server_default=text("0"),
    )
    observacao = db.Column(db.Text)

    def __repr__(self):
        return (
            f"<Presenca chamada={self.chamada_id} "
            f"aluno={self.aluno_id} {self.estado}>"
        )