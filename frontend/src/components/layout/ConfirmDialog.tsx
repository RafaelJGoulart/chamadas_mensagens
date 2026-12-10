import { Button } from "../base/Button";
import { Modal } from "./Modal";

export interface ConfirmDialogProps {
  aberto: boolean;
  titulo: string;
  mensagem: string;
  confirmarRotulo?: string;
  cancelarRotulo?: string;
  perigo?: boolean;
  carregando?: boolean;
  onConfirmar: () => void;
  onCancelar: () => void;
}

/**
 * Confirmação de ação destrutiva. O título é obrigatório e sempre entra no
 * DOM — corrige o bug do modal antigo, que exibia "undefined".
 */
export function ConfirmDialog({
  aberto,
  titulo,
  mensagem,
  confirmarRotulo = "Confirmar",
  cancelarRotulo = "Cancelar",
  perigo = true,
  carregando = false,
  onConfirmar,
  onCancelar,
}: ConfirmDialogProps) {
  return (
    <Modal
      aberto={aberto}
      titulo={titulo}
      aoFechar={onCancelar}
      tamanho="sm"
      acoes={
        <>
          <Button
            variant="secondary"
            onClick={onCancelar}
            disabled={carregando}
            data-foco-inicial
          >
            {cancelarRotulo}
          </Button>
          <Button
            variant={perigo ? "danger" : "primary"}
            onClick={onConfirmar}
            loading={carregando}
          >
            {confirmarRotulo}
          </Button>
        </>
      }
    >
      <p>{mensagem}</p>
    </Modal>
  );
}
