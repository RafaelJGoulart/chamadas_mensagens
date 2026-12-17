"""Histórico de mensagens de contato enviadas e relatório em Excel."""
from datetime import datetime
from io import BytesIO
from uuid import uuid4

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from sqlalchemy.exc import IntegrityError

from extensions import db
from models import Aluno, MensagemEnviada
from services.estatisticas import ROTULOS_SITUACAO


def mensagem_enviada_json(registro):
    return {
        "id": registro.id,
        "aluno_id": registro.aluno_id,
        "aluno_nome": registro.aluno_nome,
        "turma": registro.turma or "",
        "telefone": registro.telefone,
        "rotulo_contato": registro.rotulo_contato or "",
        "situacao": registro.situacao or "",
        "mensagem": registro.mensagem,
        "data_envio": registro.data_envio.isoformat(timespec="seconds")
        if registro.data_envio
        else None,
    }


def _turmas_do_aluno(aluno):
    nomes = set()
    for matricula in aluno.matriculas.filter_by(ativa=True):
        if matricula.turma is not None:
            nomes.add(matricula.turma.nome)
    if not nomes:
        for matricula in aluno.matriculas:
            if matricula.turma is not None:
                nomes.add(matricula.turma.nome)
    return ", ".join(sorted(nomes))


def registrar_mensagem_enviada(
    aluno_id,
    telefone,
    mensagem,
    situacao=None,
    rotulo_contato=None,
    chave_evento=None,
):
    """Registra um envio de mensagem e devolve ``(registro, criado)``.

    A ``chave_evento`` torna o registro idempotente: reenvios da mesma
    chave devolvem o registro existente em vez de duplicar.
    """
    try:
        aluno_id = int(aluno_id)
    except (TypeError, ValueError):
        raise ValueError("Aluno inválido.") from None

    aluno = db.session.get(Aluno, aluno_id)
    if aluno is None:
        raise ValueError("Aluno não encontrado.")

    telefone = (telefone or "").strip()
    if not telefone:
        raise ValueError("Informe o telefone utilizado no envio.")

    mensagem = (mensagem or "").strip()
    if not mensagem:
        raise ValueError("A mensagem enviada não pode ficar vazia.")

    if situacao not in ROTULOS_SITUACAO:
        situacao = None

    chave = (chave_evento or "").strip()[:80] or uuid4().hex
    existente = MensagemEnviada.query.filter_by(chave_evento=chave).first()
    if existente is not None:
        return existente, False

    registro = MensagemEnviada(
        aluno_id=aluno.id,
        aluno_nome=aluno.nome,
        turma=_turmas_do_aluno(aluno),
        telefone=telefone[:60],
        rotulo_contato=(rotulo_contato or "").strip()[:80] or None,
        situacao=situacao,
        mensagem=mensagem,
        chave_evento=chave,
        data_envio=datetime.now(),
    )
    db.session.add(registro)
    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        existente = MensagemEnviada.query.filter_by(
            chave_evento=chave
        ).first()
        if existente is not None:
            return existente, False
        raise
    return registro, True


def listar_mensagens_enviadas():
    return (
        MensagemEnviada.query.order_by(
            MensagemEnviada.data_envio.asc(), MensagemEnviada.id.asc()
        )
        .all()
    )


CABECALHOS = (
    "Data do envio",
    "Nome do aluno",
    "Turma",
    "Contato utilizado",
    "Mensagem enviada",
)
LARGURAS = (20, 34, 24, 22, 72)


def gerar_excel_mensagens(registros):
    """Gera o relatório de mensagens enviadas em .xlsx (bytes)."""
    wb = Workbook()
    ws = wb.active
    ws.title = "Mensagens enviadas"

    borda = Border(
        left=Side(style="thin", color="D1D5DB"),
        right=Side(style="thin", color="D1D5DB"),
        top=Side(style="thin", color="D1D5DB"),
        bottom=Side(style="thin", color="D1D5DB"),
    )
    fundo_cabecalho = PatternFill(
        "solid", fgColor="1D4ED8"
    )
    fonte_cabecalho = Font(bold=True, color="FFFFFF", size=11)
    alinhamento_cabecalho = Alignment(
        horizontal="center", vertical="center", wrap_text=True
    )
    alinhamento_celula = Alignment(vertical="top", wrap_text=True)

    ws.append(list(CABECALHOS))
    for indice, largura in enumerate(LARGURAS, start=1):
        ws.column_dimensions[get_column_letter(indice)].width = largura
    for celula in ws[1]:
        celula.font = fonte_cabecalho
        celula.fill = fundo_cabecalho
        celula.alignment = alinhamento_cabecalho
        celula.border = borda
    ws.row_dimensions[1].height = 24

    for registro in registros:
        ws.append(
            [
                registro.data_envio,
                registro.aluno_nome,
                registro.turma or "",
                registro.telefone,
                registro.mensagem,
            ]
        )
        linha = ws.max_row
        for coluna in range(1, len(CABECALHOS) + 1):
            celula = ws.cell(row=linha, column=coluna)
            celula.alignment = alinhamento_celula
            celula.border = borda
        ws.cell(row=linha, column=1).number_format = "dd/mm/yyyy hh:mm"

    ws.freeze_panes = "A2"
    ws.auto_filter.ref = f"A1:{get_column_letter(len(CABECALHOS))}{ws.max_row}"

    # Configuração de impressão adequada para arquivamento.
    ws.page_setup.orientation = ws.ORIENTATION_LANDSCAPE
    ws.page_setup.fitToWidth = 1
    ws.page_setup.fitToHeight = 0
    ws.sheet_properties.pageSetUpPr.fitToPage = True
    ws.print_title_rows = "1:1"
    ws.oddFooter.center.text = "Página &P de &N"

    destino = BytesIO()
    wb.save(destino)
    return destino.getvalue()
