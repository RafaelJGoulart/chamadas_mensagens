import type { ReactNode } from "react";
import type {
  ChamadaResumo,
  EstadoPresenca,
  LinhaMatriz,
} from "../../types/models";
import { Badge } from "../base/Badge";
import { Icon } from "../base/Icon";
import styles from "./AttendanceMatrix.module.css";

const ROTULOS: Record<EstadoPresenca, string> = {
  frequente: "Presente",
  ausente: "Falta",
  reposicao: "Reposição",
};

export interface AttendanceMatrixProps {
  chamadas: ChamadaResumo[];
  linhas: LinhaMatriz[];
  /** Ações extras no topo da coluna (ex.: mover matéria, excluir chamada). */
  acoesColuna?: (chamada: ChamadaResumo) => ReactNode;
  onMudarEstado?: (
    alunoId: number,
    chamadaId: number,
    estado: EstadoPresenca,
  ) => void;
  carregando?: boolean;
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
 * Cada célula é um seletor nativo de três estados — acessível por teclado
 * e sem depender de clique direito.
 */
export function AttendanceMatrix({
  chamadas,
  linhas,
  acoesColuna,
  onMudarEstado,
  carregando = false,
}: AttendanceMatrixProps) {
  if (!carregando && (chamadas.length === 0 || linhas.length === 0)) {
    return null;
  }

  return (
    <div className={styles.envolve}>
      <table className={styles.tabela} aria-busy={carregando || undefined}>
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
                    <select
                      className={`${styles.estado} ${styles[estado]}`}
                      value={estado}
                      disabled={!onMudarEstado}
                      aria-label={`Presença de ${linha.aluno.nome} em ${formatarDataCompleta(chamada.data)}`}
                      onChange={(evento) =>
                        onMudarEstado?.(
                          linha.aluno.id,
                          chamada.id,
                          evento.target.value as EstadoPresenca,
                        )
                      }
                    >
                      <option value="frequente">{ROTULOS.frequente}</option>
                      <option value="ausente">{ROTULOS.ausente}</option>
                      <option value="reposicao">{ROTULOS.reposicao}</option>
                    </select>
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
                      {linha.estados.filter((item) => item !== "ausente").length}/
                      {linha.total}
                    </span>
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
