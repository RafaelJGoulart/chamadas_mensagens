export interface LogoProps {
  /** Lado do quadrado, em pixels. */
  size?: number;
  className?: string;
}

/**
 * Marca do Prisma.
 *
 * O símbolo é o mesmo de `public/logo-prisma.svg` e do favicon, desenhado
 * inline para ficar nítido em qualquer tamanho e acompanhar a cor do tema
 * sem depender de uma requisição extra.
 */
export function Logo({ size = 28, className }: LogoProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 512 512"
      role="presentation"
      focusable="false"
    >
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M256 16 C272 16 284 24 294 38 L485 317 C498 336 499 359 486 377 C481 384 474 389 465 394 L276 491 C263 498 249 498 236 491 L45 389 C27 380 16 364 16 345 C16 335 19 325 26 316 L218 38 C228 24 240 16 256 16 Z M236 67 C238 67 240 69 240 72 L240 447 C240 452 235 455 230 452 L56 360 C45 354 43 344 50 334 L231 70 C232 68 234 67 236 67 Z"
      />
    </svg>
  );
}
