import type { ReactNode } from "react";
import styles from "./EmptyState.module.css";

export interface EmptyStateProps {
  title: string;
  description?: string;
  /** Ícone ou ilustração curta. */
  icon?: ReactNode;
  /** Botão de ação principal. */
  action?: ReactNode;
}

export function EmptyState({
  title,
  description,
  icon,
  action,
}: EmptyStateProps) {
  return (
    <div className={styles.vazio}>
      {icon ? (
        <span className={styles.icone} aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <p className={styles.titulo}>{title}</p>
      {description ? <p className={styles.descricao}>{description}</p> : null}
      {action ? <div className={styles.acao}>{action}</div> : null}
    </div>
  );
}
