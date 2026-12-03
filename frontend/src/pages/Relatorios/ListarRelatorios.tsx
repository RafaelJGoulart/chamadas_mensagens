import { useState } from "react";
import { Alert } from "../../components/base/Alert";
import { Badge } from "../../components/base/Badge";
import { Button } from "../../components/base/Button";
import { Icon } from "../../components/base/Icon";
import { Card } from "../../components/layout/Card";
import { PageHeader } from "../../components/layout/PageHeader";
import { MonthYearFilter } from "../../components/product/MonthYearFilter";
import { useApiQuery } from "../../hooks/useApi";
import styles from "./Relatorios.module.css";

interface TurmaFrequencia {
  id: number;
  nome: string;
  curso: string;
  frequencia: number;
  acima_50pct: boolean;
  total_chamadas: number;
  total_alunos: number;
  total_presencas: number;
}

interface AlunoFalta {
  id: number;
  nome: string;
  total_faltas: number;
}

interface AlunoBaixa {
  id?: number;
  nome?: string;
  percentual?: number;
  faltas?: number;
  turmas?: string[];
  wa_link?: string | null;
  [chave: string]: unknown;
}

interface Opcoes {
  meses: { valor: number; nome: string }[];
  ano_atual: number;
  mes_atual: number;
}

function formatarPercentual(valor: number | undefined) {
  return typeof valor === "number" ? `${valor.toFixed(1)}%` : "—";
}

function hoje() {
  const agora = new Date();
  return { ano: agora.getFullYear(), mes: agora.getMonth() + 1 };
}

export function ListarRelatoriosPage() {
  const [periodo, setPeriodo] = useState(hoje);
  const [baixando, setBaixando] = useState(false);

  const opcoes = useApiQuery<Opcoes>(["opcoes"], "/api/opcoes");
  const meses = opcoes.data?.meses ?? [];

  const indicadores = useApiQuery<{
    alunos_ativos: number;
    turmas_ativas: number;
  }>(["relatorios", "indicadores"], "/api/relatorios/indicadores");

  const frequencia = useApiQuery<TurmaFrequencia[]>(
    ["relatorios", "frequencia"],
    "/api/relatorios/frequencia",
  );

  const ausentes = useApiQuery<{ alunos: AlunoFalta[] }>(
    ["relatorios", "ausentes"],
    "/api/relatorios/alunos-ausentes",
  );

  const baixa = useApiQuery<{ ano: number; mes: number; alunos: AlunoBaixa[] }>(
    ["relatorios", "baixa-frequencia", periodo.ano, periodo.mes],
    `/api/relatorios/baixa-frequencia?ano=${periodo.ano}&mes=${periodo.mes}`,
  );

  const turmas = frequencia.data ?? [];

  function baixarPdf() {
    setBaixando(true);
    const url = `/api/relatorios/pdf?ano=${periodo.ano}&mes=${periodo.mes}`;
    window.location.assign(url);
    window.setTimeout(() => setBaixando(false), 1200);
  }

  return (
    <>
      <PageHeader
        trilha="Relatórios"
        title="Relatórios"
        description="Frequência por turma e alunos que precisam de atenção."
        actions={
          <Button
            variant="secondary"
            iconLeft={<Icon name="download" />}
            loading={baixando}
            onClick={baixarPdf}
          >
            Baixar PDF do mês
          </Button>
        }
      />

      <div className={styles.filtro}>
        {meses.length > 0 ? (
          <MonthYearFilter
            mes={periodo.mes}
            ano={periodo.ano}
            meses={meses}
            onChange={setPeriodo}
            idPrefixo="relatorio"
            rotulo="Período do relatório"
          />
        ) : null}
      </div>

      <div className={styles.indicadores}>
        <Card>
          <span className={styles.rotulo}>Alunos ativos</span>
          <strong className={styles.numero}>
            {indicadores.data?.alunos_ativos ?? "—"}
          </strong>
        </Card>
        <Card>
          <span className={styles.rotulo}>Turmas ativas</span>
          <strong className={styles.numero}>
            {indicadores.data?.turmas_ativas ?? "—"}
          </strong>
        </Card>
      </div>

      <Card title="Frequência por turma">
        {frequencia.isPending ? (
          <p className={styles.estado}>Carregando…</p>
        ) : frequencia.isError ? (
          <Alert variant="danger" title="Não foi possível carregar a frequência">
            Verifique se o servidor está rodando e tente novamente.
          </Alert>
        ) : turmas.length === 0 ? (
          <p className={styles.estado}>
            Nenhuma turma ativa com chamadas lançadas.
          </p>
        ) : (
          <div className={styles.tabelaEnvolucro}>
            <table className={styles.tabela}>
              <thead>
                <tr>
                  <th>Turma</th>
                  <th>Curso</th>
                  <th className={styles.direita}>Chamadas</th>
                  <th className={styles.direita}>Frequência</th>
                  <th className={styles.direita}>Situação</th>
                </tr>
              </thead>
              <tbody>
                {turmas.map((turma) => (
                  <tr key={turma.id}>
                    <td>
                      <strong>{turma.nome}</strong>
                    </td>
                    <td>{turma.curso}</td>
                    <td className={styles.direita}>{turma.total_chamadas}</td>
                    <td className={styles.direita}>
                      {formatarPercentual(turma.frequencia)}
                    </td>
                    <td className={styles.direita}>
                      {turma.total_presencas === 0 ? (
                        <Badge variant="neutral">Sem dados</Badge>
                      ) : turma.acima_50pct ? (
                        <Badge variant="success">Frequente</Badge>
                      ) : (
                        <Badge variant="warning">Atenção</Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className={styles.duas}>
        <Card title="Alunos com mais ausências">
          {ausentes.isPending ? (
            <p className={styles.estado}>Carregando…</p>
          ) : ausentes.isError ? (
            <Alert variant="danger" title="Erro ao carregar">
              Tente novamente em instantes.
            </Alert>
          ) : (ausentes.data?.alunos.length ?? 0) === 0 ? (
            <p className={styles.estado}>Nenhuma ausência registrada.</p>
          ) : (
            <ul className={styles.lista}>
              {ausentes.data?.alunos.map((aluno) => (
                <li key={aluno.id}>
                  <span>{aluno.nome}</span>
                  <Badge variant="warning" dot={false}>
                    {aluno.total_faltas} falta(s)
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Alunos com baixa frequência no mês">
          {baixa.isPending ? (
            <p className={styles.estado}>Carregando…</p>
          ) : baixa.isError ? (
            <Alert variant="danger" title="Erro ao carregar">
              Tente novamente em instantes.
            </Alert>
          ) : (baixa.data?.alunos.length ?? 0) === 0 ? (
            <p className={styles.estado}>
              <Icon name="check" size={16} /> Nenhum aluno abaixo de 50% neste
              mês.
            </p>
          ) : (
            <ul className={styles.lista}>
              {baixa.data?.alunos.map((aluno, indice) => (
                <li key={String(aluno.id ?? indice)}>
                  <span>{String(aluno.nome ?? "—")}</span>
                  <Badge variant="danger" dot={false}>
                    {formatarPercentual(aluno.percentual)}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
