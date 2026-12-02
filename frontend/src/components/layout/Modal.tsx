import {
  useEffect,
  useId,
  useRef,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { IconButton } from "../base/IconButton";
import styles from "./Modal.module.css";

const FOCAVEIS =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

export interface ModalProps {
  aberto: boolean;
  titulo: string;
  descricao?: string;
  children?: ReactNode;
  /** Rodapé com ações (botões). */
  acoes?: ReactNode;
  tamanho?: "sm" | "md" | "lg";
  fecharAoClicarFora?: boolean;
  aoFechar: () => void;
}

/**
 * Diálogo acessível: prende o foco, fecha com Esc, restaura o foco anterior
 * e trava a rolagem do fundo.
 */
export function Modal({
  aberto,
  titulo,
  descricao,
  children,
  acoes,
  tamanho = "md",
  fecharAoClicarFora = true,
  aoFechar,
}: ModalProps) {
  const tituloId = useId();
  const descricaoId = useId();
  const dialogo = useRef<HTMLDivElement>(null);
  const focoAnterior = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!aberto) {
      return;
    }

    focoAnterior.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focarInicial =
      dialogo.current?.querySelector<HTMLElement>("[data-foco-inicial]") ??
      dialogo.current?.querySelector<HTMLElement>(
        "input:not([type='hidden']), select, textarea",
      ) ??
      dialogo.current?.querySelector<HTMLElement>("button, a[href]");
    window.setTimeout(() => focarInicial?.focus(), 0);

    function aoTeclar(evento: KeyboardEvent) {
      if (evento.key === "Escape") {
        evento.preventDefault();
        aoFechar();
        return;
      }
      if (evento.key !== "Tab" || !dialogo.current) {
        return;
      }
      const focaveis = Array.from(
        dialogo.current.querySelectorAll<HTMLElement>(FOCAVEIS),
      ).filter((elemento) => elemento.offsetParent !== null);
      if (focaveis.length === 0) {
        evento.preventDefault();
        return;
      }
      const primeiro = focaveis[0];
      const ultimo = focaveis[focaveis.length - 1];
      const ativo = document.activeElement;

      if (evento.shiftKey && (ativo === primeiro || !dialogo.current.contains(ativo))) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && ativo === ultimo) {
        evento.preventDefault();
        primeiro.focus();
      }
    }

    document.addEventListener("keydown", aoTeclar);
    return () => {
      document.removeEventListener("keydown", aoTeclar);
      document.body.style.overflow = overflowAnterior;
      focoAnterior.current?.focus();
    };
  }, [aberto, aoFechar]);

  if (!aberto) {
    return null;
  }

  return createPortal(
    <div
      className={styles.overlay}
      onMouseDown={(evento) => {
        if (fecharAoClicarFora && evento.target === evento.currentTarget) {
          aoFechar();
        }
      }}
    >
      <div
        ref={dialogo}
        className={`${styles.dialogo} ${styles[tamanho]}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={tituloId}
        aria-describedby={descricao ? descricaoId : undefined}
      >
        <header className={styles.cabecalho}>
          <div>
            <h2 id={tituloId} className={styles.titulo}>
              {titulo}
            </h2>
            {descricao ? (
              <p id={descricaoId} className={styles.descricao}>
                {descricao}
              </p>
            ) : null}
          </div>
          <IconButton
            label="Fechar"
            icon={<span aria-hidden="true">&times;</span>}
            onClick={aoFechar}
          />
        </header>

        <div className={styles.corpo}>{children}</div>

        {acoes ? <footer className={styles.acoes}>{acoes}</footer> : null}
      </div>
    </div>,
    document.body,
  );
}
