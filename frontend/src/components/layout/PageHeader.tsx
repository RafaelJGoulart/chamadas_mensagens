import type { ReactNode } from "react";
import styles from "./PageHeader.module.css";

export interface PageHeaderProps {
  /** Caminho curto acima do título (ex.: "Turmas"). */
  trilha?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}

export function PageHeader({
  trilha,
  title,
  description,
  actions,
}: PageHeaderProps) {
  return (
    <div className={styles.header}>
      <div className={styles.texto}>
        {trilha ? <p className={styles.trilha}>{trilha}</p> : null}
        <h1>{title}</h1>
        {description ? <p className={styles.descricao}>{description}</p> : null}
      </div>
      {actions ? <div className={styles.acoes}>{actions}</div> : null}
    </div>
  );
}
