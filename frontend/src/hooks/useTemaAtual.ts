import { useSyncExternalStore } from "react";

export type TemaAtual = "claro" | "escuro";

function lerTema(): TemaAtual {
  return document.documentElement.getAttribute("data-theme") === "escuro"
    ? "escuro"
    : "claro";
}

function assinar(aoMudar: () => void) {
  const observador = new MutationObserver(aoMudar);
  observador.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  return () => observador.disconnect();
}

/**
 * Lê o tema atual e reage quando o atributo data-theme muda.
 * Usado por componentes que precisam redesenhar com as cores do tema,
 * como os gráficos do ApexCharts.
 */
export function useTemaAtual(): TemaAtual {
  return useSyncExternalStore(assinar, lerTema, () => "claro");
}
