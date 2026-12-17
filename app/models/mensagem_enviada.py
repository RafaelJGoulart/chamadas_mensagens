from datetime import datetime

from extensions import db


class MensagemEnviada(db.Model):
    """Histórico de mensagens de contato efetivamente enviadas.

    Guarda uma cópia (snapshot) dos dados no momento do envio para que o
    relatório continue íntegro mesmo que o aluno, a turma ou os modelos de
    mensagem sejam alterados depois.
    """

    __tablename__ = "mensagens_enviadas"

    id = db.Column(db.Integer, primary_key=True)
    aluno_id = db.Column(
        db.Integer,
        db.ForeignKey("alunos.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    aluno_nome = db.Column(db.String(160), nullable=False)
    turma = db.Column(db.String(255))
    telefone = db.Column(db.String(60), nullable=False)
    rotulo_contato = db.Column(db.String(80))
    situacao = db.Column(db.String(30))
    mensagem = db.Column(db.Text, nullable=False)
    chave_evento = db.Column(db.String(80), unique=True)
    data_envio = db.Column(
        db.DateTime, nullable=False, default=datetime.now
    )

    def __repr__(self):
        return (
            f"<MensagemEnviada aluno={self.aluno_id} "
            f"data={self.data_envio}>"
        )
