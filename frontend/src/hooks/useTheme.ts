import { useCallback, useEffect, useState } from "react";

export type Tema = "claro" | "escuro";

const CHAVE = "sistema-tema";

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

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", tema);
    const meta = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]',
    );
    if (meta) {
      meta.content = tema === "escuro" ? "#0d1210" : "#f7f8f7";
    }
  }, [tema]);

  const alternar = useCallback(() => {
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
