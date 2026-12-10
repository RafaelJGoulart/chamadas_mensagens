import { useState } from "react";
import { normalizarBusca } from "../lib/normalizar";

/**
 * Busca instantânea no cliente, equivalente ao `normalizar_busca` do Flask.
 *
 * @param linhas lista original
 * @param campos funções que devolvem o texto pesquisável de cada linha
 */
export function useTableFilter<T>(
  linhas: T[],
  campos: ((linha: T) => string | null | undefined)[],
) {
  const [busca, setBusca] = useState("");
  const termo = normalizarBusca(busca);

  const filtrados = termo
    ? linhas.filter((linha) =>
        campos.some((campo) =>
          normalizarBusca(campo(linha) ?? "").includes(termo),
        ),
      )
    : linhas;

  return {
    busca,
    definirBusca: setBusca,
    filtrados,
    limpando: busca.trim().length > 0,
    total: linhas.length,
  };
}
