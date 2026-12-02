import type { ReactNode } from "react";
import styles from "./Card.module.css";

export interface CardProps {
  children: ReactNode;
  /** Título opcional no topo do cartão. */
  title?: string;
  /** Conteúdo auxiliar à direita do título. */
  action?: ReactNode;
  /** Remove o preenchimento interno (tabelas coladas nas bordas). */
  flush?: boolean;
  className?: string;
}

export function Card({
  children,
  title,
  action,
  flush = false,
  className,
}: CardProps) {
  const classes = [styles.card, flush ? styles.flush : "", className ?? ""]
    .filter(Boolean)
    .join(" ");

  return (
    <section className={classes}>
      {title ? (
        <header className={styles.cabecalho}>
          <h2 className={styles.titulo}>{title}</h2>
          {action ? <div className={styles.acao}>{action}</div> : null}
        </header>
      ) : null}
      <div className={styles.corpo}>{children}</div>
    </section>
  );
}
