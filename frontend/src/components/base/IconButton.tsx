import type { ButtonHTMLAttributes, ReactNode } from "react";
import styles from "./IconButton.module.css";

export interface IconButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  /** Rótulo acessível — obrigatório, pois o botão não tem texto visível. */
  label: string;
  icon: ReactNode;
  variant?: "ghost" | "secondary" | "danger";
  size?: "sm" | "md";
}

export function IconButton({
  label,
  icon,
  variant = "ghost",
  size = "md",
  className,
  type = "button",
  ...resto
}: IconButtonProps) {
  const classes = [
    styles.botao,
    styles[variant],
    styles[size],
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      {...resto}
      type={type}
      className={classes}
      aria-label={label}
      title={label}
    >
      {icon}
    </button>
  );
}
