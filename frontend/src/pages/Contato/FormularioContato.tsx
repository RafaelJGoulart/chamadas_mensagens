import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Alert } from "../../components/base/Alert";
import { Badge } from "../../components/base/Badge";
import { Button } from "../../components/base/Button";
import { Icon } from "../../components/base/Icon";
import { Card } from "../../components/layout/Card";
import { DataTable } from "../../components/layout/DataTable";
import { EmptyState } from "../../components/layout/EmptyState";
import { PageHeader } from "../../components/layout/PageHeader";
import { MonthYearFilter } from "../../components/product/MonthYearFilter";
import { RowActions } from "../../components/product/RowActions";
import { SearchBar } from "../../components/product/SearchBar";
import {
  WhatsAppModal,
  type TelefoneContato,
} from "../../components/product/WhatsAppModal";
import { useApiQuery } from "../../hooks/useApi";
import { useTableFilter } from "../../hooks/useTableFilter";
import styles from "./Contato.module.css";

interface TelefoneApi {
  rotulo: string;
  exibido: string;
  numero_wa?: string | null;
  wa_link?: string | null;
}

interface AlunoContato {
  id: number;
  nome: string;
  responsavel: string | null;
  percentual: number;
  total: number;
  presentes: number;
  faltas: number;
  turmas: string[];
  nivel: string;
  nivel_rotulo: string;
  nivel_badge: string;
  telefones_aluno: TelefoneApi[];
  telefones_responsavel: TelefoneApi[];
  wa_link: string | null;
  mensagem: string;
}

interface RespostaBaixa {
  ano: number;
  mes: number;
  alunos: AlunoContato[];
}

interface Opcoes {
  meses: { valor: number; nome: string }[];
  ano_atual: number;
  mes_atual: number;
}

const VARIANTE_NIVEL: Record<string, "neutral" | "warning" | "danger"> = {
  "badge-neutro": "neutral",
  "badge-aviso": "warning",
  "badge-erro": "danger",
};

function hoje() {
  const agora = new Date();
  return { ano: agora.getFullYear(), mes: agora.getMonth() + 1 };
}

export function FormularioContatoPage() {
  const navegar = useNavigate();
  const [periodo, setPeriodo] = useState(hoje);
  const [contato, setContato] = useState<AlunoContato | null>(null);

  const opcoes = useApiQuery<Opcoes>(["opcoes"], "/api/opcoes");
  const consulta = useApiQuery<RespostaBaixa>(
    ["contato", "baixa-frequencia", periodo.ano, periodo.mes],
    `/api/relatorios/baixa-frequencia?ano=${periodo.ano}&mes=${periodo.mes}`,
  );

  const alunos = consulta.data?.alunos ?? [];

  const busca = useTableFilter(alunos, [
    (aluno) => aluno.nome,
    (aluno) => aluno.responsavel,
    (aluno) => aluno.turmas.join(" "),
    (aluno) => aluno.nivel_rotulo,
  ]);

  const telefones: TelefoneContato[] = contato
    ? [
        ...contato.telefones_aluno.map((telefone) => ({
          ...telefone,
          rotulo: `Aluno · ${telefone.rotulo}`,
        })),
        ...contato.telefones_responsavel.map((telefone) => ({
          ...telefone,
          rotulo: `Responsável · ${telefone.rotulo}`,
        })),
      ]
    : [];

  const contagem =
    busca.busca.trim() === ""
      ? `${busca.total} ${busca.total === 1 ? "aluno" : "alunos"} abaixo de 50%`
      : busca.filtrados.length === 0
        ? `Nenhum resultado para "${busca.busca}"`
        : `${busca.filtrados.length} resultado(s) para "${busca.busca}"`;

  return (
    <>
      <PageHeader
        trilha="Contato"
        title="Baixa frequência"
        description="Alunos ativos, sem flag de coordenação, com frequência abaixo de 50% no mês."
        actions={
          <Button
            variant="secondary"
            iconLeft={<Icon name="bar-chart-2" />}
            onClick={() => navegar("/relatorios")}
          >
            Ver relatórios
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
            idPrefixo="contato"
            rotulo="Período do contato"
          />
        ) : null}
      </div>

      <Card flush>
        <div className={styles.barra}>
          <SearchBar
            valor={busca.busca}
            onChange={busca.definirBusca}
            contagem={contagem}
            placeholder="Pesquisar aluno por nome, turma ou responsável…"
            label="Pesquisar aluno"
          />
        </div>

        {consulta.isError ? (
          <div className={styles.erro}>
            <Alert variant="danger" title="Não foi possível carregar a lista">
              Verifique se o servidor está rodando e tente novamente.
            </Alert>
            <Button
              variant="secondary"
              onClick={() => consulta.refetch()}
              loading={consulta.isFetching}
            >
              Tentar novamente
            </Button>
          </div>
        ) : (
          <DataTable
            legenda="Alunos com baixa frequência no mês"
            linhas={busca.filtrados}
            chaveLinha={(aluno) => aluno.id}
            carregando={consulta.isPending}
            colunas={[
              {
                chave: "nome",
                cabecalho: "Aluno",
                render: (aluno) => (
                  <div className={styles.aluno}>
                    <strong>{aluno.nome}</strong>
                    {aluno.responsavel ? (
                      <span className={styles.responsavel}>
                        Resp.: {aluno.responsavel}
                      </span>
                    ) : null}
                  </div>
                ),
              },
              {
                chave: "turmas",
                cabecalho: "Turmas no mês",
                render: (aluno) =>
                  aluno.turmas.length > 0
                    ? aluno.turmas.join(", ")
                    : "—",
              },
              {
                chave: "frequencia",
                cabecalho: "Frequência",
                alinhamento: "center",
                render: (aluno) => (
                  <span className={styles.frequencia}>
                    <Badge variant="danger" dot={false}>
                      {aluno.percentual.toFixed(1)}%
                    </Badge>
                    <span className={styles.contagem}>
                      {aluno.presentes}/{aluno.total}
                    </span>
                  </span>
                ),
              },
              {
                chave: "faltas",
                cabecalho: "Faltas",
                alinhamento: "center",
                render: (aluno) => (
                  <Badge
                    variant={VARIANTE_NIVEL[aluno.nivel_badge] ?? "neutral"}
                  >
                    {aluno.faltas}
                  </Badge>
                ),
              },
              {
                chave: "situacao",
                cabecalho: "Situação",
                alinhamento: "center",
                render: (aluno) => (
                  <Badge
                    variant={VARIANTE_NIVEL[aluno.nivel_badge] ?? "neutral"}
                  >
                    {aluno.nivel_rotulo}
                  </Badge>
                ),
              },
              {
                chave: "acoes",
                cabecalho: "Ações",
                alinhamento: "right",
                render: (aluno) => {
                  const temTelefone =
                    aluno.telefones_aluno.length > 0 ||
                    aluno.telefones_responsavel.length > 0;
                  return (
                    <RowActions
                      alvo={aluno.nome}
                      acoes={[
                        ...(temTelefone
                          ? [
                              {
                                rotulo: "Mensagem",
                                icone: "message-circle" as const,
                                onClick: () => setContato(aluno),
                              },
                            ]
                          : []),
                        {
                          rotulo: "Editar",
                          icone: "edit" as const,
                          onClick: () =>
                            navegar(`/alunos/${aluno.id}/editar`),
                        },
                      ]}
                    />
                  );
                },
              },
            ]}
            vazio={
              busca.busca.trim() !== "" ? (
                <EmptyState
                  icon={<Icon name="search" size={22} />}
                  title={`Nenhum resultado para "${busca.busca}"`}
                  description="Tente outro nome ou limpe a busca."
                  action={
                    <Button
                      variant="secondary"
                      onClick={() => busca.definirBusca("")}
                    >
                      Limpar busca
                    </Button>
                  }
                />
              ) : (
                <EmptyState
                  icon={<Icon name="check" size={22} />}
                  title="Nenhum aluno abaixo de 50%"
                  description="Todos os alunos ativos estão com frequência em dia neste mês."
                />
              )
            }
          />
        )}
      </Card>

      <p className={styles.dica}>
        O botão Mensagem abre o WhatsApp com o texto pronto. A reposição é
        combinada depois do lançamento da chamada.
      </p>

      {contato ? (
        <WhatsAppModal
          aberto
          aluno={{ nome: contato.nome, responsavel: contato.responsavel }}
          telefones={telefones}
          mensagem={contato.mensagem}
          onFechar={() => setContato(null)}
        />
      ) : null}
    </>
  );
}
