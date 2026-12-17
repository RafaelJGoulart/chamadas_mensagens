import { useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Alert } from "../../components/base/Alert";
import { Button } from "../../components/base/Button";
import { Icon } from "../../components/base/Icon";
import { Card } from "../../components/layout/Card";
import { ConfirmDialog } from "../../components/layout/ConfirmDialog";
import { EmptyState } from "../../components/layout/EmptyState";
import { PageHeader } from "../../components/layout/PageHeader";
import { Tabs } from "../../components/layout/Tabs";
import { AttendanceMatrix } from "../../components/product/AttendanceMatrix";
import { Grafico, coresDoGrafico } from "../../components/product/Grafico";
import { useApiQuery } from "../../hooks/useApi";
import { useTemaAtual } from "../../hooks/useTemaAtual";
import { useToast } from "../../hooks/useToast";
import { api, ApiError } from "../../lib/api";
import { formatarHorario, nomeDia } from "../../lib/formatacao";
import type {
  ChamadaResumo,
  EstadoPresenca,
  LinhaMatriz,
  MateriaResumo,
  TurmaOpcao,
} from "../../types/models";
import styles from "./Chamadas.module.css";

interface DadosMatriz {
  turma: TurmaOpcao;
  materias: MateriaResumo[];
  materia_atual_id: number | null;
  chamadas: ChamadaResumo[];
  linhas: LinhaMatriz[];
  hoje: string;
}

function formatarData(iso: string) {
  const [ano, mes, dia] = iso.split("-");
  return dia && mes && ano ? `${dia}/${mes}/${ano}` : iso;
}

export function MatrizChamadaPage() {
  const { turmaId } = useParams();
  const navegar = useNavigate();
  const { mostrar } = useToast();
  const cliente = useQueryClient();
  const [parametros, setParametros] = useSearchParams();
  const [paraExcluir, setParaExcluir] = useState<ChamadaResumo | null>(null);
  const tema = useTemaAtual();
  const cores = coresDoGrafico(tema);

  const materiaParam = parametros.get("materia");
  const materiaId = materiaParam ? Number(materiaParam) : null;
  const id = Number(turmaId);

  const caminho = `/api/chamadas/turma/${id}${
    materiaId ? `?materia=${materiaId}` : ""
  }`;
  const chave = useMemo(
    () => ["chamadas", "turma", id, materiaId ?? null],
    [id, materiaId],
  );

  const consulta = useApiQuery<DadosMatriz>(chave, caminho);
  const dados = consulta.data;

  const salvarPresenca = useMutation({
    mutationFn: (variavel: {
      alunoId: number;
      chamadaId: number;
      estado: EstadoPresenca;
      reposicaoPendente?: boolean;
    }) =>
      api<{
        estado: EstadoPresenca;
        reposicao_pendente: boolean;
        observacao: string;
      }>(
        `/api/chamadas/${variavel.chamadaId}/presenca/${variavel.alunoId}`,
        {
          method: "PATCH",
          body: {
            estado: variavel.estado,
            reposicao_pendente: Boolean(variavel.reposicaoPendente),
          },
        },
      ),
    onMutate: async (variavel) => {
      await cliente.cancelQueries({ queryKey: chave });
      const anterior = cliente.getQueryData<DadosMatriz>(chave);
      if (anterior) {
        const indice = anterior.chamadas.findIndex(
          (chamada) => chamada.id === variavel.chamadaId,
        );
        if (indice >= 0) {
          cliente.setQueryData<DadosMatriz>(chave, {
            ...anterior,
            linhas: anterior.linhas.map((linha) => {
              if (linha.aluno.id !== variavel.alunoId) {
                return linha;
              }
              const estados = [...linha.estados];
              const estadoAnterior = estados[indice] ?? "ausente";
              estados[indice] = variavel.estado;
              const pendentes = [
                ...(linha.reposicoes_pendentes ?? []),
              ];
              while (pendentes.length < estados.length) {
                pendentes.push(false);
              }
              pendentes[indice] =
                variavel.estado === "transferencia"
                  ? Boolean(variavel.reposicaoPendente)
                  : false;
              let total = linha.total;
              if (
                estadoAnterior === "transferencia" &&
                variavel.estado !== "transferencia"
              ) {
                total += 1;
              } else if (
                estadoAnterior !== "transferencia" &&
                variavel.estado === "transferencia"
              ) {
                total = Math.max(0, total - 1);
              }
              const presentes = estados.filter(
                (estado) =>
                  estado === "frequente" || estado === "reposicao",
              ).length;
              return {
                ...linha,
                estados,
                reposicoes_pendentes: pendentes,
                total,
                percentual: total
                  ? Math.round((presentes / total) * 1000) / 10
                  : null,
              };
            }),
          });
        }
      }
      return { anterior };
    },
    onError: (erro, _variavel, contexto) => {
      if (contexto?.anterior) {
        cliente.setQueryData(chave, contexto.anterior);
      }
      mostrar({
        mensagem:
          erro instanceof ApiError
            ? erro.message
            : "Não foi possível salvar a presença.",
        variant: "danger",
      });
    },
    onSettled: () => {
      cliente.invalidateQueries({ queryKey: ["chamadas"] });
    },
  });

  const mover = useMutation({
    mutationFn: (variavel: { chamadaId: number; materiaId: number }) =>
      api<{ mensagem: string }>(
        `/api/chamadas/${variavel.chamadaId}/materia/${variavel.materiaId}`,
        { method: "PATCH" },
      ),
    onSuccess: (resposta) => {
      cliente.invalidateQueries({ queryKey: ["chamadas"] });
      mostrar({ mensagem: resposta.mensagem, variant: "success" });
    },
    onError: (erro) => {
      mostrar({
        mensagem:
          erro instanceof ApiError
            ? erro.message
            : "Não foi possível mover a chamada.",
        variant: "danger",
      });
    },
  });

  const excluir = useMutation({
    mutationFn: (chamada: ChamadaResumo) =>
      api<{ mensagem: string }>(`/api/chamadas/${chamada.id}`, {
        method: "DELETE",
      }),
    onSuccess: (resposta) => {
      cliente.invalidateQueries({ queryKey: ["chamadas"] });
      mostrar({ mensagem: resposta.mensagem, variant: "success" });
      setParaExcluir(null);
    },
    onError: (erro) => {
      mostrar({
        mensagem:
          erro instanceof ApiError
            ? erro.message
            : "Não foi possível excluir a chamada.",
        variant: "danger",
      });
      setParaExcluir(null);
    },
  });

  if (consulta.isError) {
    return (
      <>
        <PageHeader trilha="Chamadas" title="Chamadas" />
        <Card>
          <Alert variant="danger" title="Não foi possível carregar a turma">
            {consulta.error instanceof ApiError
              ? consulta.error.message
              : "Verifique se o servidor está rodando e tente novamente."}
          </Alert>
          <Button variant="secondary" onClick={() => navegar("/chamadas")}>
            Voltar para chamadas
          </Button>
        </Card>
      </>
    );
  }

  if (consulta.isPending || !dados) {
    return (
      <>
        <PageHeader trilha="Chamadas" title="Carregando…" />
        <Card>
          <p className={styles.carregando}>Carregando a turma…</p>
        </Card>
      </>
    );
  }

  const { turma, materias, materia_atual_id, chamadas, linhas } = dados;
  const materiaAtual = materias.find(
    (materia) => materia.id === materia_atual_id,
  );

  const houveChamada = chamadas.length > 0;

  const contagem = linhas.reduce(
    (total, linha) => {
      for (const estado of linha.estados) {
        total[estado] += 1;
      }
      return total;
    },
    {
      frequente: 0,
      reposicao: 0,
      ausente: 0,
      transferencia: 0,
    } as Record<EstadoPresenca, number>,
  );
  const totalPresencas =
    contagem.frequente + contagem.reposicao + contagem.ausente;
  const totalRegistros = totalPresencas + contagem.transferencia;
  const transferenciasPendentes = linhas.reduce(
    (soma, linha) =>
      soma +
      linha.estados.filter(
        (estado, indice) =>
          estado === "transferencia" &&
          Boolean(linha.reposicoes_pendentes?.[indice]),
      ).length,
    0,
  );

  return (
    <>
      <PageHeader
        trilha={turma.curso ? turma.curso.nome : "Chamadas"}
        title={`Chamadas — ${turma.nome}`}
        description={[
          nomeDia(turma.dia_semana),
          formatarHorario(turma.horario_inicio, turma.horario_fim),
        ]
          .filter(Boolean)
          .join(" · ")}
        actions={
          <Button
            iconLeft={<Icon name="plus-circle" />}
            onClick={() =>
              navegar(
                `/chamadas/nova?turma=${turma.id}${
                  materia_atual_id ? `&materia=${materia_atual_id}` : ""
                }`,
              )
            }
          >
            Nova chamada
          </Button>
        }
      />

      {materias.length > 0 ? (
        <div className={styles.faixas}>
          <Tabs
            ariaLabel="Matérias da turma"
            valor={String(materia_atual_id ?? "")}
            onChange={(valor) => {
              const proximos = new URLSearchParams(parametros);
              proximos.set("materia", valor);
              setParametros(proximos, { replace: true });
            }}
            itens={materias.map((materia) => ({
              id: String(materia.id),
              rotulo: materia.nome,
            }))}
          />
        </div>
      ) : null}

      {houveChamada && totalRegistros > 0 ? (
        <Card title="Resumo de presenças" className={styles.resumoCard}>
          <div className={styles.resumo}>
            <Grafico
              tipo="donut"
              altura={220}
              rotulo="Distribuição dos registros da turma entre frequente, reposição, ausente e transferência"
              series={[
                contagem.frequente,
                contagem.reposicao,
                contagem.ausente,
                contagem.transferencia,
              ]}
              opcoes={{
                labels: [
                  "Frequente",
                  "Reposição",
                  "Ausente",
                  "Transferência",
                ],
                colors: [
                  cores.verde,
                  cores.amarelo,
                  cores.vermelho,
                  cores.azul,
                ],
                legend: { show: false },
                stroke: { width: 2, colors: [cores.fundo] },
                plotOptions: {
                  pie: {
                    donut: {
                      size: "70%",
                      labels: {
                        show: true,
                        total: {
                          show: true,
                          label: "Registros",
                          formatter: () => String(totalRegistros),
                        },
                      },
                    },
                  },
                },
                tooltip: {
                  y: { formatter: (valor) => `${valor} registro(s)` },
                },
              }}
            />
            <ul className={styles.resumoLista}>
              <li>
                <span className={`${styles.amostra} ${styles.verde}`} />
                <span>Frequente</span>
                <strong>{contagem.frequente}</strong>
              </li>
              <li>
                <span className={`${styles.amostra} ${styles.amarela}`} />
                <span>Reposição</span>
                <strong>{contagem.reposicao}</strong>
              </li>
              <li>
                <span className={`${styles.amostra} ${styles.vermelha}`} />
                <span>Ausente</span>
                <strong>{contagem.ausente}</strong>
              </li>
              <li>
                <span className={`${styles.amostra} ${styles.azul}`} />
                <span>Transferência</span>
                <strong>{contagem.transferencia}</strong>
              </li>
              {transferenciasPendentes > 0 ? (
                <li className={styles.pendenteNota}>
                  <span
                    className={`${styles.amostra} ${styles.amostraPendente}`}
                  />
                  <span>
                    {transferenciasPendentes} com reposição pendente
                  </span>
                </li>
              ) : null}
            </ul>
          </div>
        </Card>
      ) : null}

      {linhas.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Icon name="users" size={22} />}
            title="Nenhum aluno ativo matriculado"
            description="Matricule alunos nesta turma para lançar chamadas."
            action={
              <Button
                iconLeft={<Icon name="plus-circle" />}
                onClick={() => navegar("/matriculas/nova")}
              >
                Matricular alunos
              </Button>
            }
          />
        </Card>
      ) : !houveChamada ? (
        <Card>
          <EmptyState
            icon={<Icon name="calendar" size={22} />}
            title={
              materiaAtual
                ? `Nenhuma chamada em ${materiaAtual.nome}`
                : "Nenhuma chamada registrada"
            }
            description="Abra a primeira chamada desta turma."
            action={
              <Button
                iconLeft={<Icon name="calendar" />}
                onClick={() =>
                  navegar(
                    `/chamadas/nova?turma=${turma.id}${
                      materia_atual_id ? `&materia=${materia_atual_id}` : ""
                    }`,
                  )
                }
              >
                Abrir primeira chamada
              </Button>
            }
          />
        </Card>
      ) : (
        <Card flush>
          <p className={styles.legenda}>
            <span>
              <span className={`${styles.amostra} ${styles.verde}`} />
              Frequente
            </span>
            <span>
              <span className={`${styles.amostra} ${styles.amarela}`} />
              Reposição
            </span>
            <span>
              <span className={`${styles.amostra} ${styles.vermelha}`} />
              Ausente
            </span>
            <span>
              <span className={`${styles.amostra} ${styles.azul}`} />
              Transferência ⇄
            </span>
            <span className={styles.dica}>
              Botão direito para alterar o estado · ponto no canto = reposição
              pendente
            </span>
          </p>

          <AttendanceMatrix
            chamadas={chamadas}
            linhas={linhas}
            carregando={salvarPresenca.isPending}
            permitirCliqueNasCelulas={false}
            onMudarEstado={(alunoId, chamadaId, estado, reposicaoPendente) =>
              salvarPresenca.mutate({
                alunoId,
                chamadaId,
                estado,
                reposicaoPendente,
              })
            }
            acoesColuna={(chamada) => (
              <div className={styles.acoesColuna}>
                <select
                  className={styles.mover}
                  value=""
                  aria-label={`Mover chamada de ${formatarData(chamada.data)} para outra matéria`}
                  disabled={mover.isPending || materias.length < 2}
                  onChange={(evento) => {
                    const destino = Number(evento.target.value);
                    evento.target.value = "";
                    if (destino) {
                      mover.mutate({ chamadaId: chamada.id, materiaId: destino });
                    }
                  }}
                >
                  <option value="">Mover…</option>
                  {materias
                    .filter((materia) => materia.id !== materia_atual_id)
                    .map((materia) => (
                      <option key={materia.id} value={materia.id}>
                        {materia.nome}
                      </option>
                    ))}
                </select>
                <button
                  type="button"
                  className={styles.botaoExcluir}
                  aria-label={`Excluir chamada de ${formatarData(chamada.data)}`}
                  title={`Excluir chamada de ${formatarData(chamada.data)}`}
                  onClick={() => setParaExcluir(chamada)}
                >
                  <Icon name="trash-2" size={14} />
                </button>
              </div>
            )}
          />
        </Card>
      )}

      <ConfirmDialog
        aberto={paraExcluir !== null}
        titulo="Excluir chamada?"
        mensagem={
          paraExcluir
            ? `Remover a chamada de ${formatarData(paraExcluir.data)}? As presenças lançadas nela também serão apagadas.`
            : ""
        }
        confirmarRotulo="Excluir"
        carregando={excluir.isPending}
        onConfirmar={() => paraExcluir && excluir.mutate(paraExcluir)}
        onCancelar={() => setParaExcluir(null)}
      />
    </>
  );
}
