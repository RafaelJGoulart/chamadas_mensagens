import type { ReactNode } from "react";
import { Badge, type BadgeVariant } from "../base/Badge";
import { ProgressBar } from "./ProgressBar";
import styles from "./ClassCard.module.css";

export interface ClassCardProps {
  titulo: string;
  subtitulo: string;
  /** Frequência média do mês (0–100) ou null quando não há chamadas. */
  percentual: number | null;
  etiqueta?: { texto: string; variant: BadgeVariant };
  /** Texto abaixo da barra; por padrão, o percentual de presença. */
  legenda?: string;
  acao?: ReactNode;
  /** Linha extra no rodapé (ex.: quantidade de alunos). */
  detalhe?: string;
}

export function ClassCard({
  titulo,
  subtitulo,
  percentual,
  etiqueta,
  legenda,
  acao,
  detalhe,
}: ClassCardProps) {
  return (
    <article className={styles.card}>
      <header className={styles.cabecalho}>
        <div>
          <h3 className={styles.titulo}>{titulo}</h3>
          <p className={styles.subtitulo}>{subtitulo}</p>
        </div>
        {etiqueta ? (
          <Badge variant={etiqueta.variant}>{etiqueta.texto}</Badge>
        ) : null}
      </header>

      {percentual === null ? (
        <p className={styles.semDados}>Sem chamadas no período.</p>
      ) : (
        <>
          <ProgressBar
            valor={percentual}
            rotulo={`Presença média de ${titulo}`}
            mostrarValor={false}
          />
          <p className={styles.legenda}>
            {legenda ??
              `${percentual.toLocaleString("pt-BR", {
                maximumFractionDigits: 1,
              })}% de presença no mês`}
          </p>
        </>
      )}

      {detalhe ? <p className={styles.detalhe}>{detalhe}</p> : null}

      {acao ? <div className={styles.acao}>{acao}</div> : null}
    </article>
  );
}
