import type { ReactNode } from "react";
import styles from "./Field.module.css";

export interface FieldProps {
  label: string;
  htmlFor: string;
  hint?: string;
  error?: string;
  success?: string;
  required?: boolean;
  children: ReactNode;
}

export function Field({
  label,
  htmlFor,
  hint,
  error,
  success,
  required = false,
  children,
}: FieldProps) {
  const ajudaId = hint ? `${htmlFor}-dica` : undefined;
  const erroId = error ? `${htmlFor}-erro` : undefined;

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={htmlFor}>
        {label}
        {required ? (
          <span className={styles.required} aria-hidden="true">
            *
          </span>
        ) : null}
      </label>
      {children}
      {hint ? (
        <span className={styles.hint} id={ajudaId}>
          {hint}
        </span>
      ) : null}
      {error ? (
        <span className={styles.error} id={erroId}>
          {error}
        </span>
      ) : null}
      {!error && success ? (
        <span className={styles.success}>{success}</span>
      ) : null}
    </div>
  );
}
