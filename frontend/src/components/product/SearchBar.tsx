import { useId } from "react";
import { Icon } from "../base/Icon";
import styles from "./SearchBar.module.css";

export interface SearchBarProps {
  valor: string;
  onChange: (valor: string) => void;
  placeholder?: string;
  /** Nome do campo para leitores de tela (não aparece visualmente). */
  label?: string;
  /** Texto de contagem exibido abaixo, ex.: "3 resultados para \"ana\"". */
  contagem?: string;
}

export function SearchBar({
  valor,
  onChange,
  placeholder = "Pesquisar…",
  label = "Pesquisar",
  contagem,
}: SearchBarProps) {
  const id = useId();

  return (
    <div className={styles.bloco}>
      <div className={styles.campo}>
        <Icon name="search" size={18} className={styles.icone} />
        <input
          id={id}
          type="search"
          className={styles.input}
          value={valor}
          onChange={(evento) => onChange(evento.target.value)}
          placeholder={placeholder}
          aria-label={label}
          autoComplete="off"
        />
        {valor ? (
          <button
            type="button"
            className={styles.limpar}
            onClick={() => onChange("")}
            aria-label="Limpar busca"
          >
            &times;
          </button>
        ) : null}
      </div>
      {contagem ? (
        <p className={styles.contagem} role="status">
          {contagem}
        </p>
      ) : null}
    </div>
  );
}
