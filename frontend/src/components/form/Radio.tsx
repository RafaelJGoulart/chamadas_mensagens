import type { InputHTMLAttributes, ReactNode } from "react";
import styles from "./choice.module.css";

export interface RadioProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: ReactNode;
  hint?: string;
}

export function Radio({ label, hint, className, id, ...resto }: RadioProps) {
  const classes = [styles.choice, className ?? ""].filter(Boolean).join(" ");
  const dicaId = hint && id ? `${id}-dica` : undefined;

  return (
    <div className={styles.bloco}>
      <label className={classes} htmlFor={id}>
        <input
          {...resto}
          id={id}
          type="radio"
          className={styles.input}
          aria-describedby={dicaId}
        />
        <span>{label}</span>
      </label>
      {hint ? (
        <span className={styles.hint} id={dicaId}>
          {hint}
        </span>
      ) : null}
    </div>
  );
}
