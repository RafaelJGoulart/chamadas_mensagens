import type { ReactNode } from "react";
import styles from "./Badge.module.css";

export type BadgeVariant =
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "neutral";

export interface BadgeProps {
  variant?: BadgeVariant;
  children: ReactNode;
  /** Ponto colorido antes do texto (padrão do design system). */
  dot?: boolean;
  icon?: ReactNode;
  title?: string;
}

const variantes: Record<BadgeVariant, string> = {
  success: styles.success,
  warning: styles.warning,
  danger: styles.danger,
  info: styles.info,
  neutral: styles.neutral,
};

export function Badge({
  variant = "neutral",
  children,
  dot = true,
  icon,
  title,
}: BadgeProps) {
  const classes = [
    styles.badge,
    variantes[variant],
    dot && !icon ? "" : styles.withoutDot,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <span className={classes} title={title}>
      {icon ? (
        <span className={styles.icon} aria-hidden="true">
          {icon}
        </span>
      ) : null}
      {children}
    </span>
  );
}
