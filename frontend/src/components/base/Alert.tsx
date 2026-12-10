import type { ReactNode } from "react";
import styles from "./Alert.module.css";

export type AlertVariant = "success" | "warning" | "danger" | "info";

export interface AlertProps {
  variant?: AlertVariant;
  title?: string;
  children: ReactNode;
  onClose?: () => void;
}

const variantes: Record<AlertVariant, string> = {
  success: styles.success,
  warning: styles.warning,
  danger: styles.danger,
  info: styles.info,
};

export function Alert({
  variant = "info",
  title,
  children,
  onClose,
}: AlertProps) {
  const classes = [styles.alert, variantes[variant]].join(" ");
  const role = variant === "danger" || variant === "warning" ? "alert" : "status";

  return (
    <div className={classes} role={role}>
      <div className={styles.content}>
        {title ? <strong className={styles.title}>{title}</strong> : null}
        <div>{children}</div>
      </div>
      {onClose ? (
        <button
          type="button"
          className={styles.close}
          onClick={onClose}
          aria-label="Fechar aviso"
        >
          &times;
        </button>
      ) : null}
    </div>
  );
}
