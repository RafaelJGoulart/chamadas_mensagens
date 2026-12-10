import { useId } from "react";

export interface LogoProps {
  /** Lado do quadrado, em pixels. */
  size?: number;
  className?: string;
}

/**
 * Marca do sistema.
 *
 * A arte é a mesma de `public/favicon.svg` (bloco azul com prancheta e check),
 * desenhada inline para ficar nítida em qualquer tamanho e acompanhar o tema
 * sem depender de uma requisição extra. Se o favicon mudar, replique aqui.
 */
export function Logo({ size = 28, className }: LogoProps) {
  // useId evita ids duplicados quando a marca aparece mais de uma vez.
  const gradiente = `logo-${useId().replace(/:/g, "")}`;

  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 32 32"
      role="presentation"
      focusable="false"
    >
      <defs>
        <linearGradient id={gradiente} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#60a5fa" />
          <stop offset="1" stopColor="#2563eb" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill={`url(#${gradiente})`} />
      <g
        transform="translate(5.5 5.5) scale(0.875)"
        fill="none"
        stroke="#f8fbff"
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <polyline points="9 11 12 14 22 4" />
        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
      </g>
    </svg>
  );
}
