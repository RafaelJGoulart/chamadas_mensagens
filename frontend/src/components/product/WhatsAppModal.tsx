import { useEffect, useId, useRef, useState, type MouseEvent } from "react";
import styles from "./WhatsAppModal.module.css";
import { Alert } from "../base/Alert";
import { Button } from "../base/Button";
import { Icon } from "../base/Icon";
import { Field } from "../form/Field";
import { Textarea } from "../form/Textarea";
import { Modal } from "../layout/Modal";
import { useToast } from "../../hooks/useToast";
import { api } from "../../services/api";

export interface TelefoneContato {
  rotulo: string;
  exibido: string;
  numero_wa?: string | null;
  wa_link?: string | null;
}

export interface WhatsAppModalProps {
  aberto: boolean;
  /** Aluno do envio; sem ele (ex.: demo do design system) não registra histórico. */
  alunoId?: number;
  aluno: { nome: string; responsavel?: string | null };
  situacao?: string;
  telefones: TelefoneContato[];
  mensagem: string;
  onFechar: () => void;
}

function gerarChaveEvento() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Prévia editável da mensagem e atalhos para o WhatsApp.
 * Abre o wa.me com o texto pronto e registra o envio no histórico ao
 * clicar no telefone (com chave idempotente para evitar duplicidade).
 */
export function WhatsAppModal({
  aberto,
  alunoId,
  aluno,
  situacao,
  telefones,
  mensagem,
  onFechar,
}: WhatsAppModalProps) {
  const { mostrar } = useToast();
  const idMensagem = useId();
  const [texto, setTexto] = useState(mensagem);
  const [copiado, setCopiado] = useState(false);
  const chaves = useRef<Map<string, string>>(new Map());

  useEffect(() => {
    setTexto(mensagem);
    setCopiado(false);
    chaves.current.clear();
  }, [mensagem, alunoId]);


  const validos = telefones
    .map((telefone) => {
      const link = telefone.numero_wa
        ? `https://wa.me/${telefone.numero_wa}?text=${encodeURIComponent(texto)}`
        : telefone.wa_link;
      return { ...telefone, link };
    })
    .filter((telefone) => Boolean(telefone.link));

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 2500);
    } catch {
      setCopiado(false);
    }
  }

  function aoAbrirWhatsApp(
    evento: MouseEvent<HTMLAnchorElement>,
    telefone: TelefoneContato,
  ) {
    if (!texto.trim()) {
      evento.preventDefault();
      mostrar({
        mensagem: "Escreva a mensagem antes de abrir o WhatsApp.",
        variant: "warning",
      });
      return;
    }

    if (alunoId === undefined) {
      return;
    }

    const identificador = `${telefone.rotulo}|${telefone.numero_wa}|${texto}`;
    let chave = chaves.current.get(identificador);
    if (!chave) {
      chave = gerarChaveEvento();
      chaves.current.set(identificador, chave);
    }

    api("/api/relatorios/mensagens-enviadas", {
      method: "POST",
      body: {
        aluno_id: alunoId,
        telefone: telefone.exibido,
        rotulo_contato: telefone.rotulo,
        situacao,
        mensagem: texto,
        chave_evento: chave,
      },
    })
      .then(() => {
        mostrar({
          mensagem: "Envio registrado no histórico.",
          variant: "success",
        });
      })
      .catch(() => {
        mostrar({
          mensagem:
            "A mensagem foi aberta, mas não foi possível registrá-la no histórico.",
          variant: "warning",
        });
      });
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
        <Field
          label="Mensagem"
          htmlFor={idMensagem}
          hint="Você pode ajustar o texto antes de abrir o WhatsApp. O histórico guarda a versão enviada."
        >
          <Textarea
            id={idMensagem}
            rows={8}
            value={texto}
            onChange={(evento) => setTexto(evento.target.value)}
          />
        </Field>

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
                href={telefone.link ?? "#"}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(evento) =>
                  aoAbrirWhatsApp(evento, telefone)
                }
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
          enviar — o envio é registrado ao clicar no telefone.
        </p>
      </div>
    </Modal>
  );
}
