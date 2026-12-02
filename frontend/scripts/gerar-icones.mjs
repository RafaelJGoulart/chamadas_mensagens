/**
 * Gera src/components/base/icones.tsx a partir dos SVGs oficiais em
 * app/static/icons (coleção Feather usada pelo sistema).
 *
 * Uso: npm run icones
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const aqui = path.dirname(fileURLToPath(import.meta.url));
const raizProjeto = path.resolve(aqui, "..", "..");
const pastaOrigem = path.join(raizProjeto, "app", "static", "icons");
const arquivoDestino = path.join(
  aqui,
  "..",
  "src",
  "components",
  "base",
  "icones.tsx",
);

function converter(svg) {
  const encontrado = svg.match(
    /<svg[^>]*viewBox="([^"]+)"[^>]*>([\s\S]*?)<\/svg>/i,
  );
  if (!encontrado) {
    throw new Error("SVG sem viewBox");
  }

  let conteudo = encontrado[2].trim();
  // Atributos com hífen viram camelCase para o JSX.
  conteudo = conteudo.replace(
    /\s([a-z]+)-([a-z]+)=/g,
    (_, inicio, fim) => ` ${inicio}${fim[0].toUpperCase()}${fim.slice(1)}=`,
  );
  // Tags vazias viram auto-fechadas.
  conteudo = conteudo.replace(/<([a-z]+)([^>]*?)\s*><\/\1>/gi, "<$1$2 />");
  conteudo = conteudo.replace(/\s{2,}/g, " ");

  return conteudo;
}

const arquivos = fs
  .readdirSync(pastaOrigem)
  .filter((nome) => nome.endsWith(".svg") && nome !== "favicon.svg")
  .sort();

const entradas = arquivos
  .map((nome) => {
    const id = nome.replace(/\.svg$/, "");
    const svg = fs.readFileSync(path.join(pastaOrigem, nome), "utf8");
    return `  ${JSON.stringify(id)}: (\n    <>\n      ${converter(svg)}\n    </>\n  ),`;
  })
  .join("\n");

const conteudo = `// Arquivo gerado por scripts/gerar-icones.mjs. Não edite à mão.
// Fonte: app/static/icons/*.svg (Feather, 24x24).
import type { ReactElement } from "react";

export const ICONES = {
${entradas}
} as const satisfies Record<string, ReactElement>;

export type NomeIcone = keyof typeof ICONES;
`;

fs.mkdirSync(path.dirname(arquivoDestino), { recursive: true });
fs.writeFileSync(arquivoDestino, conteudo, "utf8");

console.log(
  `Gerados ${arquivos.length} ícones em ${path.relative(raizProjeto, arquivoDestino)}`,
);
