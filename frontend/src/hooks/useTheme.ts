import { useCallback, useEffect, useRef, useState } from "react";

export type Tema = "claro" | "escuro";

const CHAVE = "sistema-tema";
const DURACAO_TRANSICAO = 400;

function temaInicial(): Tema {
  const atual = document.documentElement.getAttribute("data-theme");
  if (atual === "claro" || atual === "escuro") {
    return atual;
  }
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches
    ? "escuro"
    : "claro";
}

/**
 * Tema claro/escuro com preferência salva.
 * O atributo data-theme já é aplicado no index.html antes da primeira pintura.
 */
export function useTheme() {
  const [tema, setTema] = useState<Tema>(temaInicial);
  const temporizador = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (temporizador.current !== null) {
        window.clearTimeout(temporizador.current);
      }
      document.documentElement.classList.remove("tema-transicao");
    };
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", tema);
    const meta = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]',
    );
    if (meta) {
      meta.content = tema === "escuro" ? "#0a0a0a" : "#f6f8fb";
    }
  }, [tema]);

  const alternar = useCallback(() => {
    if (!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      const raiz = document.documentElement;
      raiz.classList.add("tema-transicao");
      if (temporizador.current !== null) {
        window.clearTimeout(temporizador.current);
      }
      temporizador.current = window.setTimeout(() => {
        raiz.classList.remove("tema-transicao");
        temporizador.current = null;
      }, DURACAO_TRANSICAO);
    }
    setTema((atual) => {
      const proximo: Tema = atual === "claro" ? "escuro" : "claro";
      try {
        localStorage.setItem(CHAVE, proximo);
      } catch {
        // Sem localStorage (modo privado): o tema vale só nesta sessão.
      }
      return proximo;
    });
  }, []);

  return { tema, alternar };
}
