import type { InputHTMLAttributes } from "react";
import styles from "./controls.module.css";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
  valid?: boolean;
}

export function Input({ invalid, valid, className, ...resto }: InputProps) {
  const classes = [
    styles.control,
    invalid ? styles.invalid : "",
    valid && !invalid ? styles.valid : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <input
      {...resto}
      className={classes}
      aria-invalid={invalid || undefined}
    />
  );
}
