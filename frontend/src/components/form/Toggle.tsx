import type { ReactNode } from "react";
import styles from "./Toggle.module.css";

export interface ToggleProps {
  id: string;
  label: ReactNode;
  checked: boolean;
  onChange: (marcado: boolean) => void;
  hint?: string;
  disabled?: boolean;
}

/** Interruptor binário acessível (role="switch"). */
export function Toggle({
  id,
  label,
  checked,
  onChange,
  hint,
  disabled = false,
}: ToggleProps) {
  const dicaId = hint ? `${id}-dica` : undefined;

  return (
    <div className={styles.bloco}>
      <div className={styles.linha}>
        <button
          type="button"
          id={id}
          role="switch"
          aria-checked={checked}
          aria-describedby={dicaId}
          disabled={disabled}
          className={styles.trilho}
          onClick={() => onChange(!checked)}
        >
          <span className={styles.bolinha} />
        </button>
        <label className={styles.label} htmlFor={id}>
          {label}
        </label>
      </div>
      {hint ? (
        <span className={styles.hint} id={dicaId}>
          {hint}
        </span>
      ) : null}
    </div>
  );
}
