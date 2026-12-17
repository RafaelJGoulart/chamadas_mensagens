import { useState } from "react";
import { Alert } from "../../components/base/Alert";
import { Badge } from "../../components/base/Badge";
import { Button } from "../../components/base/Button";
import { Icon } from "../../components/base/Icon";
import { Card } from "../../components/layout/Card";
import { PageHeader } from "../../components/layout/PageHeader";
import { Grafico, coresDoGrafico } from "../../components/product/Grafico";
import { MonthYearFilter } from "../../components/product/MonthYearFilter";
import { useApiQuery } from "../../hooks/useApi";
import { useTemaAtual } from "../../hooks/useTemaAtual";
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
  total_transferencias?: number;
  transferencias_pendentes?: number;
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
  const [baixandoMensagens, setBaixandoMensagens] = useState(false);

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
  const turmasComDados = turmas.filter((turma) => turma.total_presencas > 0);
  const turmasFrequentes = turmasComDados.filter(
    (turma) => turma.acima_50pct,
  ).length;
  const turmasAtencao = turmasComDados.length - turmasFrequentes;
  const turmasSemDados = turmas.length - turmasComDados.length;
  const alunosAusentes = ausentes.data?.alunos ?? [];
  const tema = useTemaAtual();
  const cores = coresDoGrafico(tema);

  function baixarPdf() {
    setBaixando(true);
    const url = `/api/relatorios/pdf?ano=${periodo.ano}&mes=${periodo.mes}`;
    window.location.assign(url);
    window.setTimeout(() => setBaixando(false), 1200);
  }

  function baixarMensagensEnviadas() {
    setBaixandoMensagens(true);
    window.location.assign("/api/relatorios/mensagens-enviadas/excel");
    window.setTimeout(() => setBaixandoMensagens(false), 1200);
  }

  return (
    <>
      <PageHeader
        trilha="Relatórios"
        title="Relatórios"
        description="Frequência por turma e alunos que precisam de atenção."
        actions={
          <>
            <Button
              variant="secondary"
              iconLeft={<Icon name="download" />}
              loading={baixandoMensagens}
              onClick={baixarMensagensEnviadas}
            >
              Relatório de mensagens enviadas
            </Button>
            <Button
              variant="secondary"
              iconLeft={<Icon name="download" />}
              loading={baixando}
              onClick={baixarPdf}
            >
              Baixar PDF do mês
            </Button>
          </>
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

      <div className={styles.graficos}>
        <Card title="Frequência por turma">
          {frequencia.isPending ? (
            <p className={styles.estado}>Carregando…</p>
          ) : frequencia.isError ? (
            <Alert
              variant="danger"
              title="Não foi possível carregar a frequência"
            >
              Verifique se o servidor está rodando e tente novamente.
            </Alert>
          ) : turmasComDados.length === 0 ? (
            <p className={styles.estado}>
              Nenhuma turma ativa com chamadas lançadas.
            </p>
          ) : (
            <Grafico
              tipo="bar"
              altura={320}
              rotulo="Percentual de frequência de cada turma"
              series={[
                {
                  name: "Frequência",
                  data: turmasComDados.map((turma) => turma.frequencia),
                },
              ]}
              opcoes={{
                xaxis: {
                  categories: turmasComDados.map((turma) => turma.nome),
                },
                yaxis: {
                  min: 0,
                  max: 100,
                  labels: {
                    formatter: (valor) => `${Math.round(valor)}%`,
                  },
                },
                tooltip: {
                  y: { formatter: (valor) => `${Number(valor ?? 0).toFixed(1)}%` },
                },
                fill: {
                  type: "gradient",
                  gradient: {
                    shadeIntensity: 0.25,
                    opacityFrom: 1,
                    opacityTo: 0.8,
                    stops: [0, 100],
                  },
                },
              }}
            />
          )}
        </Card>

        <Card title="Turmas por situação">
          {frequencia.isPending ? (
            <p className={styles.estado}>Carregando…</p>
          ) : frequencia.isError ? (
            <Alert
              variant="danger"
              title="Não foi possível carregar a frequência"
            >
              Verifique se o servidor está rodando e tente novamente.
            </Alert>
          ) : turmas.length === 0 ? (
            <p className={styles.estado}>Nenhuma turma ativa cadastrada.</p>
          ) : (
            <Grafico
              tipo="donut"
              altura={320}
              rotulo="Quantidade de turmas frequentes, em atenção e sem dados"
              series={[turmasFrequentes, turmasAtencao, turmasSemDados]}
              opcoes={{
                labels: ["Frequentes", "Atenção", "Sem dados"],
                colors: [cores.verde, cores.amarelo, cores.neutro],
                legend: { position: "bottom" },
                stroke: { width: 2, colors: [cores.fundo] },
                plotOptions: {
                  pie: {
                    donut: {
                      size: "72%",
                      labels: {
                        show: true,
                        total: {
                          show: true,
                          label: "Turmas",
                          formatter: () => String(turmas.length),
                        },
                      },
                    },
                  },
                },
                tooltip: {
                  y: { formatter: (valor) => `${valor} turma(s)` },
                },
              }}
            />
          )}
        </Card>
      </div>

      <Card title="Detalhe por turma">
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
                  <th className={styles.direita}>Transferências</th>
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
                      {turma.total_transferencias ?? 0}
                      {(turma.transferencias_pendentes ?? 0) > 0
                        ? ` (${turma.transferencias_pendentes} pend.)`
                        : ""}
                    </td>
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
          ) : alunosAusentes.length === 0 ? (
            <p className={styles.estado}>Nenhuma ausência registrada.</p>
          ) : (
            <Grafico
              tipo="bar"
              altura={Math.max(240, alunosAusentes.length * 36)}
              rotulo="Alunos com mais ausências registradas"
              series={[
                {
                  name: "Ausências",
                  data: alunosAusentes.map((aluno) => aluno.total_faltas),
                },
              ]}
              opcoes={{
                colors: [cores.vermelho],
                plotOptions: {
                  bar: {
                    horizontal: true,
                    borderRadius: 5,
                    borderRadiusApplication: "end",
                    barHeight: "62%",
                  },
                },
                dataLabels: {
                  enabled: true,
                  formatter: (valor) => String(Math.round(Number(valor))),
                },
                xaxis: {
                  categories: alunosAusentes.map((aluno) => aluno.nome),
                  labels: {
                    formatter: (valor) => String(Math.round(Number(valor))),
                  },
                },
                tooltip: {
                  y: { formatter: (valor) => `${valor} falta(s)` },
                },
              }}
            />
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
