import type { NomeIcone } from "./icones";
import { ICONES } from "./icones";
import styles from "./Icon.module.css";

export interface IconProps {
  name: NomeIcone;
  size?: number;
  /** Rótulo acessível. Sem ele o ícone é decorativo (aria-hidden). */
  label?: string;
  className?: string;
}

export function Icon({ name, size = 18, label, className }: IconProps) {
  const classes = [styles.icon, className].filter(Boolean).join(" ");

  return (
    <svg
      className={classes}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={label ? "img" : undefined}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      {label ? <title>{label}</title> : null}
      {ICONES[name]}
    </svg>
  );
}
