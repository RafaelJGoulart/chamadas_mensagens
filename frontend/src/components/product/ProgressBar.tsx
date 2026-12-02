import styles from "./ProgressBar.module.css";

export interface ProgressBarProps {
  /** 0 a 100. */
  valor: number;
  rotulo: string;
  /** "auto" usa verde a partir de 50%, amarelo a partir de 30%. */
  tom?: "auto" | "ok" | "warn" | "err";
  mostrarValor?: boolean;
}

export function ProgressBar({
  valor,
  rotulo,
  tom = "auto",
  mostrarValor = true,
}: ProgressBarProps) {
  const seguro = Math.min(100, Math.max(0, Math.round(valor * 10) / 10));
  const tomFinal =
    tom === "auto" ? (seguro >= 50 ? "ok" : seguro >= 30 ? "warn" : "err") : tom;

  return (
    <div className={styles.bloco}>
      <div
        className={styles.trilho}
        role="progressbar"
        aria-valuenow={seguro}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={rotulo}
      >
        <span
          className={`${styles.preenchimento} ${styles[tomFinal]}`}
          style={{ width: `${seguro}%` }}
        />
      </div>
      {mostrarValor ? (
        <span className={styles.valor}>{seguro.toLocaleString("pt-BR")}%</span>
      ) : null}
    </div>
  );
}
