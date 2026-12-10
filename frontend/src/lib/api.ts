/**
 * Cliente HTTP do SPA.
 *
 * - Sempre same-origin (o Flask serve o build), então o cookie de sessão
 *   viaja automaticamente e o CSRF é lido de /api/csrf.
 * - Erros da API viram ApiError com mensagem e campos por formulário.
 */

export interface ErroApiCorpo {
  erro?: string;
  campos?: Record<string, string>;
}

export class ApiError extends Error {
  status: number;
  campos: Record<string, string>;

  constructor(status: number, mensagem: string, campos?: Record<string, string>) {
    super(mensagem);
    this.name = "ApiError";
    this.status = status;
    this.campos = campos ?? {};
  }
}

let tokenAtual: string | null = null;

export async function obterCsrf(recarregar = false): Promise<string> {
  if (tokenAtual && !recarregar) {
    return tokenAtual;
  }
  const resposta = await fetch("/api/csrf", {
    credentials: "same-origin",
    headers: { Accept: "application/json" },
  });
  if (!resposta.ok) {
    throw new ApiError(resposta.status, "Não foi possível iniciar a sessão.");
  }
  const dados = (await resposta.json()) as { csrf_token: string };
  tokenAtual = dados.csrf_token;
  return tokenAtual;
}

export interface OpcoesRequisicao {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  /** Enviar como multipart (upload de planilhas). */
  formData?: FormData;
  signal?: AbortSignal;
}

async function interpretar<T>(resposta: Response): Promise<T> {
  if (resposta.status === 204) {
    return undefined as T;
  }
  const tipo = resposta.headers.get("content-type") ?? "";
  const corpo = tipo.includes("application/json")
    ? ((await resposta.json()) as unknown)
    : await resposta.text();

  if (!resposta.ok) {
    const dados = (typeof corpo === "object" && corpo !== null ? corpo : {}) as ErroApiCorpo;
    throw new ApiError(
      resposta.status,
      dados.erro ?? `Falha na requisição (${resposta.status}).`,
      dados.campos,
    );
  }
  return corpo as T;
}

export async function api<T>(
  caminho: string,
  opcoes: OpcoesRequisicao = {},
): Promise<T> {
  const metodo = opcoes.method ?? "GET";
  const cabecalhos: Record<string, string> = { Accept: "application/json" };
  let corpo: BodyInit | undefined;

  if (metodo !== "GET") {
    cabecalhos["X-CSRF-Token"] = await obterCsrf();
  }

  if (opcoes.formData) {
    corpo = opcoes.formData;
  } else if (opcoes.body !== undefined) {
    cabecalhos["Content-Type"] = "application/json";
    corpo = JSON.stringify(opcoes.body);
  }

  const resposta = await fetch(caminho, {
    method: metodo,
    credentials: "same-origin",
    headers: cabecalhos,
    body: corpo,
    signal: opcoes.signal,
  });

  // Token expirado/sessão nova: busca de novo e repete uma vez.
  const tipoErro = resposta.headers.get("content-type") ?? "";
  if (resposta.status === 400 && metodo !== "GET" && !tipoErro.includes("json")) {
    const novo = await obterCsrf(true);
    cabecalhos["X-CSRF-Token"] = novo;
    const nova = await fetch(caminho, {
      method: metodo,
      credentials: "same-origin",
      headers: cabecalhos,
      body: corpo,
      signal: opcoes.signal,
    });
    return interpretar<T>(nova);
  }

  return interpretar<T>(resposta);
}
