import type { ReactNode } from "react";
import type {
  ChamadaResumo,
  EstadoPresenca,
  LinhaMatriz,
} from "../../types/models";
import { Badge } from "../base/Badge";
import { Icon } from "../base/Icon";
import { AttendanceCheckbox } from "./AttendanceCheckbox";
import styles from "./AttendanceMatrix.module.css";

export interface AttendanceMatrixProps {
  chamadas: ChamadaResumo[];
  linhas: LinhaMatriz[];
  /** Ações extras no topo da coluna (ex.: mover matéria, excluir chamada). */
  acoesColuna?: (chamada: ChamadaResumo) => ReactNode;
  onMudarEstado?: (
    alunoId: number,
    chamadaId: number,
    estado: EstadoPresenca,
    reposicaoPendente?: boolean,
  ) => void;
  carregando?: boolean;
  /**
   * Permite marcar/desmarcar com clique esquerdo nas células.
   * `false` (chamadas já lançadas) restringe a alteração ao botão direito.
   */
  permitirCliqueNasCelulas?: boolean;
  /**
   * Coluna extra destacada no final da tabela, usada para lançar uma nova
   * chamada na própria matriz sem sair da tela.
   */
  novaChamada?: {
    cabecalho: ReactNode;
    celula: (linha: LinhaMatriz) => ReactNode;
  };
  /**
   * Escurece as colunas já lançadas com uma camada preta translúcida,
   * mantendo em destaque o nome dos alunos e a coluna de nova chamada.
   */
  focarNovaChamada?: boolean;
}

function formatarData(iso: string): string {
  const [, mes, dia] = iso.split("-");
  return `${dia}/${mes}`;
}

function formatarDataCompleta(iso: string): string {
  const [ano, mes, dia] = iso.split("-");
  return `${dia}/${mes}/${ano}`;
}

/**
 * Matriz de presenças: alunos nas linhas, chamadas nas colunas.
 * Cada célula é um checkbox colorido: vazio = ausente, verde = presente,
 * amarelo = reposição e azul = transferência. O menu de estados abre com o
 * botão direito. Transferência não conta como presença nem como falta.
 */
export function AttendanceMatrix({
  chamadas,
  linhas,
  acoesColuna,
  onMudarEstado,
  carregando = false,
  permitirCliqueNasCelulas = true,
  novaChamada,
  focarNovaChamada = false,
}: AttendanceMatrixProps) {
  if (
    !carregando &&
    (linhas.length === 0 || (chamadas.length === 0 && !novaChamada))
  ) {
    return null;
  }

  return (
    <div className={styles.envolve}>
      <table
        className={`${styles.tabela} ${
          focarNovaChamada && novaChamada ? styles.focoNova : ""
        }`}
        aria-busy={carregando || undefined}
      >
        <caption className="sr-only">
          Matriz de presenças por aluno e data de chamada
        </caption>
        <thead>
          <tr>
            <th scope="col" className={styles.nome}>
              Aluno
            </th>
            {chamadas.map((chamada) => (
              <th key={chamada.id} scope="col" className={styles.colunaData}>
                <span
                  className={styles.data}
                  title={
                    chamada.conteudo
                      ? `${formatarDataCompleta(chamada.data)} · ${chamada.conteudo}`
                      : formatarDataCompleta(chamada.data)
                  }
                >
                  {formatarData(chamada.data)}
                </span>
                {acoesColuna ? (
                  <div className={styles.acoesColuna}>
                    {acoesColuna(chamada)}
                  </div>
                ) : null}
              </th>
            ))}
            <th scope="col" className={styles.centro}>
              Coordenação
            </th>
            <th scope="col" className={styles.centro}>
              Freq. total
            </th>
            {novaChamada ? (
              <th scope="col" className={styles.colunaNova}>
                {novaChamada.cabecalho}
              </th>
            ) : null}
          </tr>
        </thead>

        <tbody>
          {linhas.map((linha) => (
            <tr
              key={linha.aluno.id}
              className={linha.aluno.flag_coordenacao ? styles.coordenacao : undefined}
            >
              <th scope="row" className={styles.nome}>
                {linha.aluno.nome}
              </th>

              {chamadas.map((chamada, indice) => {
                const estado = linha.estados[indice] ?? "ausente";
                return (
                  <td key={chamada.id} className={styles.celula}>
                    <AttendanceCheckbox
                      estado={estado}
                      alunoNome={linha.aluno.nome}
                      data={formatarDataCompleta(chamada.data)}
                      reposicaoPendente={
                        linha.reposicoes_pendentes?.[indice] ?? false
                      }
                      disabled={!onMudarEstado}
                      permitirClique={permitirCliqueNasCelulas}
                      onChange={(novo, pendente) =>
                        onMudarEstado?.(
                          linha.aluno.id,
                          chamada.id,
                          novo,
                          pendente,
                        )
                      }
                    />
                  </td>
                );
              })}

              <td className={styles.centro}>
                {linha.aluno.flag_coordenacao ? (
                  <Badge variant="warning" icon={<Icon name="flag" size={12} />}>
                    Coordenação
                  </Badge>
                ) : (
                  <span className={styles.traco}>—</span>
                )}
              </td>

              <td className={styles.centro}>
                {linha.percentual === null ? (
                  <span className={styles.traco}>—</span>
                ) : (
                  <span className={styles.frequencia}>
                    <Badge
                      variant={linha.percentual >= 50 ? "success" : "danger"}
                    >
                      {linha.percentual.toLocaleString("pt-BR", {
                        maximumFractionDigits: 1,
                      })}
                      %
                    </Badge>
                    <span className={styles.contagem}>
                      {linha.estados.filter(
                        (item) =>
                          item === "frequente" || item === "reposicao",
                      ).length}
                      /{linha.total}
                    </span>
                  </span>
                )}
              </td>

              {novaChamada ? (
                <td className={`${styles.celulaNova} ${styles.celula}`}>
                  {novaChamada.celula(linha)}
                </td>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
