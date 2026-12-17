import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Alert } from "../components/base/Alert";
import { Button } from "../components/base/Button";
import { Icon } from "../components/base/Icon";
import { Card } from "../components/layout/Card";
import { PageHeader } from "../components/layout/PageHeader";
import { ClassCard } from "../components/product/ClassCard";
import { Grafico, coresDoGrafico } from "../components/product/Grafico";
import { MonthYearFilter } from "../components/product/MonthYearFilter";
import { useApiQuery } from "../hooks/useApi";
import { useTemaAtual } from "../hooks/useTemaAtual";
import styles from "./Inicio.module.css";

interface Saude {
  ok: boolean;
  versao: string;
}

interface Opcoes {
  meses: { valor: number; nome: string }[];
  ano_atual: number;
  mes_atual: number;
}

interface TurmaMes {
  turma_id: number;
  turma_nome: string;
  total: number;
  frequentes: number;
  abaixo: number;
  percentual: number | null;
}

interface Mensal {
  ano: number;
  mes: number;
  total_alunos_com_dados: number;
  alunos_frequentes: number;
  alunos_abaixo: number;
  percentual_frequentes: number | null;
  total_transferencias?: number;
  transferencias_pendentes?: number;
  por_turma: TurmaMes[];
}

interface ChamadaResumo {
  id: number;
  data: string;
  turma_id: number;
  turma_nome: string;
  materia_id: number | null;
  materia_nome: string;
  conteudo: string;
}

function formatarData(iso: string) {
  const [ano, mes, dia] = iso.split("-");
  return dia && mes && ano ? `${dia}/${mes}/${ano}` : iso;
}

function hoje() {
  const agora = new Date();
  return { ano: agora.getFullYear(), mes: agora.getMonth() + 1 };
}

export function InicioPage() {
  const navegar = useNavigate();
  const [periodo, setPeriodo] = useState(hoje);
  const hojePeriodo = hoje();

  const saude = useApiQuery<Saude>(["saude"], "/api/health");
  const opcoes = useApiQuery<Opcoes>(["opcoes"], "/api/opcoes");
  const indicadores = useApiQuery<{
    alunos_ativos: number;
    turmas_ativas: number;
  }>(["relatorios", "indicadores"], "/api/relatorios/indicadores");
  const mensal = useApiQuery<Mensal>(
    ["relatorios", "mensal", periodo.ano, periodo.mes],
    `/api/relatorios/mensal?ano=${periodo.ano}&mes=${periodo.mes}`,
  );
  const chamadas = useApiQuery<{ chamadas: ChamadaResumo[] }>(
    ["chamadas"],
    "/api/chamadas",
  );

  const turmas = mensal.data?.por_turma ?? [];
  const turmasComPercentual = turmas.filter(
    (turma): turma is TurmaMes & { percentual: number } =>
      turma.percentual !== null,
  );
  const recentes = (chamadas.data?.chamadas ?? []).slice(0, 5);
  const tema = useTemaAtual();
  const cores = coresDoGrafico(tema);

  return (
    <>
      <PageHeader
        trilha="Início"
        title="Painel"
        description="Resumo do mês e atalhos para as tarefas do dia."
        actions={
          <Button
            iconLeft={<Icon name="plus-circle" />}
            onClick={() => navegar("/chamadas/nova")}
          >
            Nova chamada
          </Button>
        }
      />

      <div className={styles.filtro}>
        {opcoes.data ? (
          <MonthYearFilter
            mes={periodo.mes}
            ano={periodo.ano}
            meses={opcoes.data.meses}
            onChange={setPeriodo}
            idPrefixo="inicio"
            rotulo="Período do painel"
          />
        ) : null}
        {saude.isError ? (
          <Alert variant="danger" title="API indisponível">
            O Flask não respondeu em <code>/api/health</code>.
          </Alert>
        ) : saude.data ? (
          <span className={styles.conexao}>
            <Icon name="check" size={14} /> API {saude.data.versao}
          </span>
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
        <Card>
          <span className={styles.rotulo}>Alunos frequentes no mês</span>
          <strong className={styles.numero}>
            {mensal.data?.alunos_frequentes ?? "—"}
          </strong>
          <span className={styles.rodapeIndicador}>
            {mensal.data?.percentual_frequentes === null ||
            mensal.data?.percentual_frequentes === undefined
              ? "Sem chamadas no período"
              : `${mensal.data.percentual_frequentes.toFixed(1)}% dos alunos com dados`}
          </span>
        </Card>
        <Card>
          <span className={styles.rotulo}>Abaixo de 50%</span>
          <strong className={styles.numero}>
            {mensal.data?.alunos_abaixo ?? "—"}
          </strong>
          <span className={styles.rodapeIndicador}>
            {periodo.mes === hojePeriodo.mes && periodo.ano === hojePeriodo.ano
              ? "No mês atual"
              : "No período selecionado"}
          </span>
        </Card>
        <Card>
          <span className={styles.rotulo}>Transferências no mês</span>
          <strong className={styles.numero}>
            {mensal.data?.total_transferencias ?? "—"}
          </strong>
          <span className={styles.rodapeIndicador}>
            {(mensal.data?.transferencias_pendentes ?? 0) > 0
              ? `${mensal.data?.transferencias_pendentes} com reposição pendente`
              : "Sem reposição pendente"}
          </span>
        </Card>
      </div>

      <div className={styles.graficos}>
        <Card title="Frequência por turma no mês">
          {mensal.isPending ? (
            <p className={styles.estado}>Carregando…</p>
          ) : mensal.isError ? (
            <Alert variant="danger" title="Não foi possível carregar o resumo">
              Tente novamente em instantes.
            </Alert>
          ) : turmasComPercentual.length === 0 ? (
            <p className={styles.estado}>
              Nenhuma turma com chamadas nesse período.
            </p>
          ) : (
            <Grafico
              tipo="bar"
              altura={300}
              rotulo="Percentual de frequência por turma no mês"
              series={[
                {
                  name: "Frequência",
                  data: turmasComPercentual.map((turma) => turma.percentual),
                },
              ]}
              opcoes={{
                xaxis: {
                  categories: turmasComPercentual.map(
                    (turma) => turma.turma_nome,
                  ),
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

        <Card title="Situação dos alunos no mês">
          {mensal.isPending ? (
            <p className={styles.estado}>Carregando…</p>
          ) : mensal.isError ? (
            <Alert variant="danger" title="Não foi possível carregar o resumo">
              Tente novamente em instantes.
            </Alert>
          ) : (mensal.data?.total_alunos_com_dados ?? 0) === 0 ? (
            <p className={styles.estado}>Sem chamadas no período.</p>
          ) : (
            <Grafico
              tipo="donut"
              altura={300}
              rotulo="Distribuição dos alunos entre frequentes e abaixo de 50%"
              series={[
                mensal.data?.alunos_frequentes ?? 0,
                mensal.data?.alunos_abaixo ?? 0,
              ]}
              opcoes={{
                labels: ["Frequentes", "Abaixo de 50%"],
                colors: [cores.verde, cores.amarelo],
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
                          label: "Com dados",
                          formatter: () =>
                            String(
                              mensal.data?.total_alunos_com_dados ?? 0,
                            ),
                        },
                      },
                    },
                  },
                },
                tooltip: {
                  y: { formatter: (valor) => `${valor} aluno(s)` },
                },
              }}
            />
          )}
        </Card>
      </div>

      <Card title="Turmas do mês">
        {mensal.isPending ? (
          <p className={styles.estado}>Carregando…</p>
        ) : mensal.isError ? (
          <Alert variant="danger" title="Não foi possível carregar o resumo">
            Tente novamente em instantes.
          </Alert>
        ) : turmas.length === 0 ? (
          <p className={styles.estado}>
            Nenhuma turma com chamadas nesse período.
          </p>
        ) : (
          <div className={styles.turmas}>
            {turmas.map((turma) => (
              <ClassCard
                key={turma.turma_id}
                titulo={turma.turma_nome}
                subtitulo={`${turma.total} aluno(s) com dados`}
                percentual={turma.percentual}
                etiqueta={
                  turma.percentual === null
                    ? undefined
                    : turma.percentual >= 50
                      ? { texto: "Frequente", variant: "success" }
                      : { texto: "Atenção", variant: "warning" }
                }
                detalhe={`${turma.frequentes} frequente(s) · ${turma.abaixo} abaixo de 50%`}
                acao={
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      navegar(`/chamadas/turma/${turma.turma_id}`)
                    }
                  >
                    Abrir chamadas
                  </Button>
                }
              />
            ))}
          </div>
        )}
      </Card>

      <Card title="Chamadas recentes">
        {chamadas.isPending ? (
          <p className={styles.estado}>Carregando…</p>
        ) : chamadas.isError ? (
          <Alert variant="danger" title="Não foi possível carregar as chamadas">
            Tente novamente em instantes.
          </Alert>
        ) : recentes.length === 0 ? (
          <p className={styles.estado}>
            Nenhuma chamada lançada ainda.{" "}
            <Button
              size="sm"
              variant="ghost"
              onClick={() => navegar("/chamadas/nova")}
            >
              Lançar a primeira
            </Button>
          </p>
        ) : (
          <ul className={styles.lista}>
            {recentes.map((chamada) => (
              <li key={chamada.id}>
                <div>
                  <strong>{formatarData(chamada.data)}</strong>
                  <span className={styles.detalhe}>
                    {chamada.turma_nome}
                    {chamada.materia_nome ? ` · ${chamada.materia_nome}` : ""}
                  </span>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    navegar(
                      `/chamadas/turma/${chamada.turma_id}${
                        chamada.materia_id
                          ? `?materia=${chamada.materia_id}`
                          : ""
                      }`,
                    )
                  }
                >
                  Abrir
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
