import { useState } from "react";
import styles from "./WhatsAppModal.module.css";
import { Alert } from "../base/Alert";
import { Button } from "../base/Button";
import { Icon } from "../base/Icon";
import { Modal } from "../layout/Modal";

export interface TelefoneContato {
  rotulo: string;
  exibido: string;
  numero_wa?: string | null;
  wa_link?: string | null;
}

export interface WhatsAppModalProps {
  aberto: boolean;
  aluno: { nome: string; responsavel?: string | null };
  telefones: TelefoneContato[];
  mensagem: string;
  onFechar: () => void;
}

/**
 * Prévia da mensagem e atalhos para o WhatsApp.
 * Não envia nada sozinho: abre o wa.me com o texto pronto.
 */
export function WhatsAppModal({
  aberto,
  aluno,
  telefones,
  mensagem,
  onFechar,
}: WhatsAppModalProps) {
  const [copiado, setCopiado] = useState(false);
  const validos = telefones.filter((telefone) => telefone.wa_link);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(mensagem);
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 2500);
    } catch {
      setCopiado(false);
    }
  }

  return (
    <Modal
      aberto={aberto}
      titulo={`Mensagem para ${aluno.nome}`}
      descricao={
        aluno.responsavel ? `Responsável: ${aluno.responsavel}` : undefined
      }
      aoFechar={onFechar}
      acoes={
        <>
          <Button
            variant="secondary"
            onClick={copiar}
            iconLeft={<Icon name="clipboard" />}
          >
            {copiado ? "Copiado" : "Copiar mensagem"}
          </Button>
          <Button variant="secondary" onClick={onFechar}>
            Fechar
          </Button>
        </>
      }
    >
      <div className={styles.conteudo}>
        <div className={styles.previa}>{mensagem}</div>

        {validos.length === 0 ? (
          <Alert variant="warning" title="Sem telefone válido">
            Cadastre um celular com DDD para enviar pelo WhatsApp.
          </Alert>
        ) : (
          <div className={styles.telefones}>
            {validos.map((telefone) => (
              <a
                key={`${telefone.rotulo}-${telefone.numero_wa}`}
                className={styles.telefone}
                href={telefone.wa_link ?? "#"}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span className={styles.icone}>
                  <Icon name="message-circle" size={18} />
                </span>
                <span className={styles.dados}>
                  <strong>{telefone.rotulo}</strong>
                  <span>{telefone.exibido}</span>
                </span>
                <span className={styles.abrir}>Abrir no WhatsApp</span>
              </a>
            ))}
          </div>
        )}

        <p className={styles.dica}>
          O WhatsApp abre com a mensagem pronta. Confira o texto antes de
          enviar.
        </p>
      </div>
    </Modal>
  );
}
