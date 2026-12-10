import type { TextareaHTMLAttributes } from "react";
import styles from "./controls.module.css";

export interface TextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
  valid?: boolean;
}

export function Textarea({
  invalid,
  valid,
  className,
  ...resto
}: TextareaProps) {
  const classes = [
    styles.control,
    styles.textarea,
    invalid ? styles.invalid : "",
    valid && !invalid ? styles.valid : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <textarea
      {...resto}
      className={classes}
      aria-invalid={invalid || undefined}
    />
  );
}
