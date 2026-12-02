import { useRef } from "react";
import styles from "./Tabs.module.css";

export interface TabItem {
  id: string;
  rotulo: string;
  contagem?: number;
}

export interface TabsProps {
  itens: TabItem[];
  valor: string;
  onChange: (id: string) => void;
  /** Nome do conjunto de abas para leitores de tela. */
  ariaLabel: string;
}

/** Abas com navegação por setas, Home e End. */
export function Tabs({ itens, valor, onChange, ariaLabel }: TabsProps) {
  const lista = useRef<HTMLDivElement>(null);

  function focar(indice: number) {
    const botoes = lista.current?.querySelectorAll<HTMLButtonElement>(
      '[role="tab"]',
    );
    const alvo = botoes?.[indice];
    if (alvo) {
      alvo.focus();
      onChange(itens[indice].id);
    }
  }

  function aoTeclar(evento: React.KeyboardEvent, indice: number) {
    const ultimo = itens.length - 1;
    switch (evento.key) {
      case "ArrowRight":
        evento.preventDefault();
        focar(indice === ultimo ? 0 : indice + 1);
        break;
      case "ArrowLeft":
        evento.preventDefault();
        focar(indice === 0 ? ultimo : indice - 1);
        break;
      case "Home":
        evento.preventDefault();
        focar(0);
        break;
      case "End":
        evento.preventDefault();
        focar(ultimo);
        break;
      default:
        break;
    }
  }

  return (
    <div
      ref={lista}
      className={styles.tabs}
      role="tablist"
      aria-label={ariaLabel}
    >
      {itens.map((item, indice) => {
        const ativo = item.id === valor;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={ativo}
            tabIndex={ativo ? 0 : -1}
            className={[styles.tab, ativo ? styles.ativo : ""]
              .filter(Boolean)
              .join(" ")}
            onClick={() => onChange(item.id)}
            onKeyDown={(evento) => aoTeclar(evento, indice)}
          >
            {item.rotulo}
            {item.contagem !== undefined ? (
              <span className={styles.contagem}>{item.contagem}</span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
