import { useRef } from "react";
import type { EstadoPresenca } from "../../types/models";
import styles from "./AttendanceMenu.module.css";

const OPCOES: { valor: EstadoPresenca; rotulo: string; classe: string }[] = [
  { valor: "frequente", rotulo: "Presente", classe: "presente" },
  { valor: "ausente", rotulo: "Falta", classe: "falta" },
  { valor: "reposicao", rotulo: "Reposição", classe: "reposicao" },
];

export interface AttendanceMenuProps {
  valor: EstadoPresenca;
  onChange: (estado: EstadoPresenca) => void;
  /** Nome do aluno para o rótulo acessível do grupo. */
  alunoNome: string;
  disabled?: boolean;
  tamanho?: "sm" | "md";
}

/**
 * Seletor de presença com três estados.
 * Setas movem e já selecionam; Home/End vão ao primeiro/último.
 */
export function AttendanceMenu({
  valor,
  onChange,
  alunoNome,
  disabled = false,
  tamanho = "md",
}: AttendanceMenuProps) {
  const grupo = useRef<HTMLDivElement>(null);

  function selecionar(indice: number) {
    const opcao = OPCOES[(indice + OPCOES.length) % OPCOES.length];
    onChange(opcao.valor);
    grupo.current
      ?.querySelectorAll<HTMLButtonElement>("button")
      [OPCOES.indexOf(opcao)]?.focus();
  }

  function aoTeclar(evento: React.KeyboardEvent, indice: number) {
    switch (evento.key) {
      case "ArrowRight":
      case "ArrowDown":
        evento.preventDefault();
        selecionar(indice + 1);
        break;
      case "ArrowLeft":
      case "ArrowUp":
        evento.preventDefault();
        selecionar(indice - 1);
        break;
      case "Home":
        evento.preventDefault();
        selecionar(0);
        break;
      case "End":
        evento.preventDefault();
        selecionar(OPCOES.length - 1);
        break;
      default:
        break;
    }
  }

  return (
    <div
      ref={grupo}
      className={`${styles.grupo} ${tamanho === "sm" ? styles.sm : ""}`}
      role="group"
      aria-label={`Presença de ${alunoNome}`}
    >
      {OPCOES.map((opcao, indice) => {
        const ativo = opcao.valor === valor;
        return (
          <button
            key={opcao.valor}
            type="button"
            className={[styles.opcao, ativo ? styles[opcao.classe] : ""]
              .filter(Boolean)
              .join(" ")}
            aria-pressed={ativo}
            disabled={disabled}
            tabIndex={ativo ? 0 : -1}
            onClick={() => onChange(opcao.valor)}
            onKeyDown={(evento) => aoTeclar(evento, indice)}
          >
            {opcao.rotulo}
          </button>
        );
      })}
    </div>
  );
}
