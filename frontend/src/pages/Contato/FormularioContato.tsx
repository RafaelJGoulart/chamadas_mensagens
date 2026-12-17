import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Alert } from "../../components/base/Alert";
import { Badge, type BadgeVariant } from "../../components/base/Badge";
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
  faltas_consecutivas: number;
  situacao: string;
  situacao_rotulo: string;
  turmas: string[];
  nivel: string;
  nivel_rotulo: string;
  nivel_badge: string;
  telefone: string | null;
  telefone_rotulo: string | null;
  telefones_aluno: TelefoneApi[];
  telefones_responsavel: TelefoneApi[];
  wa_link: string | null;
  mensagem: string;
}

interface RespostaContato {
  ano: number;
  mes: number;
  alunos: AlunoContato[];
}

interface Opcoes {
  meses: { valor: number; nome: string }[];
  ano_atual: number;
  mes_atual: number;
}

interface AreaSituacao {
  chave: string;
  titulo: string;
  descricao: string;
  vazio: string;
  badge: BadgeVariant;
}

const AREAS: AreaSituacao[] = [
  {
    chave: "uma_falta",
    titulo: "Uma falta consecutiva",
    descricao: "Alunos com exatamente 1 falta consecutiva.",
    vazio: "Nenhum aluno com exatamente uma falta consecutiva neste mês.",
    badge: "warning",
  },
  {
    chave: "duas_faltas",
    titulo: "Duas faltas consecutivas",
    descricao: "Alunos com exatamente 2 faltas consecutivas.",
    vazio: "Nenhum aluno com exatamente duas faltas consecutivas neste mês.",
    badge: "warning",
  },
  {
    chave: "faltas_frequentes",
    titulo: "Faltas frequentes",
    descricao: "Alunos com 3 ou mais faltas consecutivas.",
    vazio: "Nenhum aluno com três ou mais faltas consecutivas neste mês.",
    badge: "danger",
  },
];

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
  const consulta = useApiQuery<RespostaContato>(
    ["contato", "contato", periodo.ano, periodo.mes],
    `/api/relatorios/contato?ano=${periodo.ano}&mes=${periodo.mes}`,
  );

  const alunos = consulta.data?.alunos ?? [];

  const busca = useTableFilter(alunos, [
    (aluno) => aluno.nome,
    (aluno) => aluno.responsavel,
    (aluno) => aluno.turmas.join(" "),
    (aluno) => aluno.telefone,
    (aluno) => aluno.situacao_rotulo,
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

  const buscaAtiva = busca.busca.trim() !== "";
  const contagem = !buscaAtiva
    ? `${busca.total} ${busca.total === 1 ? "aluno" : "alunos"} com faltas consecutivas`
    : busca.filtrados.length === 0
      ? `Nenhum resultado para "${busca.busca}"`
      : `${busca.filtrados.length} resultado(s) para "${busca.busca}"`;

  return (
    <>
      <PageHeader
        trilha="Contato"
        title="Mensagens por situação"
        description="Alunos ativos, sem flag de coordenação, separados pela quantidade de faltas consecutivas no mês."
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
            placeholder="Pesquisar aluno por nome, turma, contato ou responsável…"
            label="Pesquisar aluno"
          />
        </div>
      </Card>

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
        <div className={styles.areas}>
          {AREAS.map((area) => {
            const todos = alunos.filter(
              (aluno) => aluno.situacao === area.chave,
            );
            const filtrados = busca.filtrados.filter(
              (aluno) => aluno.situacao === area.chave,
            );
            const totalArea = todos.length;
            const quantidade = filtrados.length;
            const rotuloContagem = consulta.isPending
              ? "Carregando…"
              : buscaAtiva && quantidade !== totalArea
                ? `${quantidade} de ${totalArea} ${totalArea === 1 ? "aluno" : "alunos"}`
                : `${totalArea} ${totalArea === 1 ? "aluno" : "alunos"}`;

            return (
              <Card
                key={area.chave}
                flush
                title={area.titulo}
                action={
                  <Badge variant={area.badge} dot={false}>
                    {rotuloContagem}
                  </Badge>
                }
              >
                <p className={styles.areaDescricao}>{area.descricao}</p>
                <DataTable
                  legenda={`${area.titulo} — alunos com faltas consecutivas`}
                  linhas={filtrados}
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
                      cabecalho: "Turmas",
                      render: (aluno) =>
                        aluno.turmas.length > 0
                          ? aluno.turmas.join(", ")
                          : "—",
                    },
                    {
                      chave: "contato",
                      cabecalho: "Contato",
                      render: (aluno) =>
                        aluno.telefone ? (
                          <div className={styles.aluno}>
                            <span>{aluno.telefone}</span>
                            {aluno.telefone_rotulo ? (
                              <span className={styles.responsavel}>
                                {aluno.telefone_rotulo}
                              </span>
                            ) : null}
                          </div>
                        ) : (
                          "—"
                        ),
                    },
                    {
                      chave: "frequencia",
                      cabecalho: "Frequência",
                      alinhamento: "center",
                      render: (aluno) => (
                        <span className={styles.frequencia}>
                          <Badge
                            variant={
                              VARIANTE_NIVEL[aluno.nivel_badge] ?? "neutral"
                            }
                            dot={false}
                          >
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
                      cabecalho: "Faltas seguidas",
                      alinhamento: "center",
                      render: (aluno) => (
                        <Badge variant={area.badge}>
                          {aluno.faltas_consecutivas}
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
                    buscaAtiva && totalArea > 0 ? (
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
                        title="Nenhum aluno nesta situação"
                        description={area.vazio}
                      />
                    )
                  }
                />
              </Card>
            );
          })}
        </div>
      )}

      <p className={styles.dica}>
        O botão Mensagem abre o WhatsApp com o texto pronto, que pode ser
        ajustado antes do envio. Ao abrir o WhatsApp por um dos telefones, o
        envio fica registrado no relatório de mensagens enviadas.
      </p>

      {contato ? (
        <WhatsAppModal
          aberto
          alunoId={contato.id}
          aluno={{ nome: contato.nome, responsavel: contato.responsavel }}
          situacao={contato.situacao}
          telefones={telefones}
          mensagem={contato.mensagem}
          onFechar={() => setContato(null)}
        />
      ) : null}
    </>
  );
}
