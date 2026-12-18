import {
  useMutation,
  useQuery,
  type QueryKey,
  type UseMutationOptions,
} from "@tanstack/react-query";
import { api, type OpcoesRequisicao } from "../services/api";

/** GET tipado com cache do TanStack Query. */
export function useApiQuery<T>(chave: QueryKey, caminho: string) {
  return useQuery({
    queryKey: chave,
    queryFn: ({ signal }) => api<T>(caminho, { signal }),
  });
}

/** Mutação tipada (POST/PATCH/DELETE) com CSRF automático. */
export function useApiMutation<TDados, TResposta = void>(
  opcoes: UseMutationOptions<TResposta, Error, TDados> & {
    caminho: (dados: TDados) => string;
    metodo?: OpcoesRequisicao["method"];
  },
) {
  const { caminho, metodo = "POST", ...resto } = opcoes;
  return useMutation<TResposta, Error, TDados>({
    ...resto,
    mutationFn: (dados) =>
      api<TResposta>(caminho(dados), { method: metodo, body: dados }),
  });
}
