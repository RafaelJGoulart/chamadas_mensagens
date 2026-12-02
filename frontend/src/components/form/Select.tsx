import type { SelectHTMLAttributes } from "react";
import styles from "./controls.module.css";

export interface SelectProps
  extends SelectHTMLAttributes<HTMLSelectElement> {
  invalid?: boolean;
  valid?: boolean;
}

export function Select({ invalid, valid, className, ...resto }: SelectProps) {
  const classes = [
    styles.control,
    invalid ? styles.invalid : "",
    valid && !invalid ? styles.valid : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <select
      {...resto}
      className={classes}
      aria-invalid={invalid || undefined}
    />
  );
}
