import type { ReactNode } from "react";
import styles from "./DataTable.module.css";

export interface Coluna<T> {
  chave: string;
  cabecalho: ReactNode;
  render?: (linha: T) => ReactNode;
  alinhamento?: "left" | "center" | "right";
  /** Largura CSS (ex.: "120px"). */
  largura?: string;
}

export interface DataTableProps<T> {
  colunas: Coluna<T>[];
  linhas: T[];
  /** Devolve uma chave estável por linha. */
  chaveLinha: (linha: T) => string | number;
  /** Descrição da tabela para leitores de tela. */
  legenda: string;
  /** Conteúdo quando não há linhas (normalmente um EmptyState). */
  vazio?: ReactNode;
  carregando?: boolean;
  aoClicarLinha?: (linha: T) => void;
}

/**
 * Tabela genérica com cabeçalho fixo, estados de carregamento e vazio.
 * Não define regra de negócio: só apresenta as colunas recebidas.
 */
export function DataTable<T>({
  colunas,
  linhas,
  chaveLinha,
  legenda,
  vazio,
  carregando = false,
  aoClicarLinha,
}: DataTableProps<T>) {
  return (
    <div className={styles.envolve}>
      <table className={styles.tabela} aria-busy={carregando || undefined}>
        <caption className="sr-only">{legenda}</caption>
        <thead>
          <tr>
            {colunas.map((coluna) => (
              <th
                key={coluna.chave}
                scope="col"
                style={coluna.largura ? { width: coluna.largura } : undefined}
                className={styles[coluna.alinhamento ?? "left"]}
              >
                {coluna.cabecalho}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {carregando ? (
            Array.from({ length: 4 }, (_, indice) => (
              <tr key={`carregando-${indice}`} className={styles.linhaCarregando}>
                {colunas.map((coluna) => (
                  <td key={coluna.chave} className={styles[coluna.alinhamento ?? "left"]}>
                    <span className={styles.esqueleto} />
                  </td>
                ))}
              </tr>
            ))
          ) : linhas.length === 0 ? (
            <tr>
              <td colSpan={colunas.length} className={styles.vazioCelula}>
                {vazio}
              </td>
            </tr>
          ) : (
            linhas.map((linha) => (
              <tr
                key={chaveLinha(linha)}
                className={aoClicarLinha ? styles.clicavel : undefined}
                onClick={aoClicarLinha ? () => aoClicarLinha(linha) : undefined}
              >
                {colunas.map((coluna) => (
                  <td
                    key={coluna.chave}
                    className={styles[coluna.alinhamento ?? "left"]}
                  >
                    {coluna.render
                      ? coluna.render(linha)
                      : String((linha as Record<string, unknown>)[coluna.chave] ?? "")}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
