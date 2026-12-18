import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Alert } from "../../components/base/Alert";
import { Button } from "../../components/base/Button";
import { Icon } from "../../components/base/Icon";
import { Input } from "../../components/form/Input";
import { Textarea } from "../../components/form/Textarea";
import { Card } from "../../components/layout/Card";
import { ConfirmDialog } from "../../components/layout/ConfirmDialog";
import { EmptyState } from "../../components/layout/EmptyState";
import { PageHeader } from "../../components/layout/PageHeader";
import { Tabs } from "../../components/layout/Tabs";
import { AttendanceCheckbox } from "../../components/product/AttendanceCheckbox";
import { AttendanceMatrix } from "../../components/product/AttendanceMatrix";
import { Grafico, coresDoGrafico } from "../../components/product/Grafico";
import { useApiQuery } from "../../hooks/useApi";
import { useTemaAtual } from "../../hooks/useTemaAtual";
import { useToast } from "../../hooks/useToast";
import { api, ApiError } from "../../services/api";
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

interface PresencaLancamento {
  aluno_id: number;
  estado: EstadoPresenca;
  reposicao_pendente: boolean;
}

interface EstadoNovo {
  estado: EstadoPresenca;
  reposicaoPendente: boolean;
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
  const [adicionando, setAdicionando] = useState(
    () => parametros.get("nova") === "1",
  );
  const [novaData, setNovaData] = useState("");
  const [novoConteudo, setNovoConteudo] = useState("");
  const [novaObservacao, setNovaObservacao] = useState("");
  const [novosEstados, setNovosEstados] = useState<
    Record<number, EstadoNovo>
  >({});
  const [erroNova, setErroNova] = useState("");
  const inicializouParam = useRef(false);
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

  useEffect(() => {
    if (!adicionando || inicializouParam.current || !dados?.hoje) {
      return;
    }
    inicializouParam.current = true;
    if (!novaData) {
      setNovaData(dados.hoje);
    }
  }, [adicionando, dados, novaData]);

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

  const criarChamada = useMutation({
    mutationFn: (variavel: {
      data: string;
      conteudo: string;
      observacao: string;
      presencas: PresencaLancamento[];
    }) =>
      api<{ chamada: ChamadaResumo; mensagem: string }>("/api/chamadas", {
        method: "POST",
        body: {
          turma_id: id,
          materia_id: consulta.data?.materia_atual_id ?? null,
          data: variavel.data,
          conteudo: variavel.conteudo,
          observacao: variavel.observacao,
          presencas: variavel.presencas,
        },
      }),
    onSuccess: (resposta) => {
      cliente.invalidateQueries({ queryKey: ["chamadas"] });
      mostrar({
        mensagem: resposta.mensagem || "Chamada salva.",
        variant: "success",
      });
      setAdicionando(false);
      setNovaData("");
      setNovoConteudo("");
      setNovaObservacao("");
      setNovosEstados({});
      setErroNova("");
      if (parametros.has("nova")) {
        const proximos = new URLSearchParams(parametros);
        proximos.delete("nova");
        setParametros(proximos, { replace: true });
      }
    },
    onError: (erro) => {
      setErroNova(
        erro instanceof ApiError
          ? erro.message
          : "Não foi possível lançar a chamada.",
      );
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

  function abrirNovaChamada() {
    setAdicionando(true);
    inicializouParam.current = true;
    setNovaData(consulta.data?.hoje ?? "");
    setNovoConteudo("");
    setNovaObservacao("");
    setNovosEstados({});
    setErroNova("");
    criarChamada.reset();
  }

  function fecharNovaChamada() {
    setAdicionando(false);
    setErroNova("");
    criarChamada.reset();
    if (parametros.has("nova")) {
      const proximos = new URLSearchParams(parametros);
      proximos.delete("nova");
      setParametros(proximos, { replace: true });
    }
  }

  function mudarEstadoNovo(
    alunoId: number,
    estado: EstadoPresenca,
    reposicaoPendente?: boolean,
  ) {
    setNovosEstados((atuais) => {
      const proximos = { ...atuais };
      if (estado === "ausente") {
        delete proximos[alunoId];
      } else {
        proximos[alunoId] = {
          estado,
          reposicaoPendente: Boolean(reposicaoPendente),
        };
      }
      return proximos;
    });
  }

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

  const {
    turma,
    materias,
    materia_atual_id,
    chamadas,
    linhas,
    hoje,
  } = dados;
  const materiaAtual = materias.find(
    (materia) => materia.id === materia_atual_id,
  );

  const houveChamada = chamadas.length > 0;

  function lancarNovaChamada() {
    setErroNova("");
    if (!materia_atual_id) {
      setErroNova("Selecione uma matéria.");
      return;
    }
    if (!novaData) {
      setErroNova("Informe a data da aula.");
      return;
    }
    if (chamadas.some((chamada) => chamada.data === novaData)) {
      setErroNova("Já existe uma chamada desta matéria nessa data.");
      return;
    }
    const presencas: PresencaLancamento[] = [];
    for (const linha of linhas) {
      const registro = novosEstados[linha.aluno.id];
      if (!registro || registro.estado === "ausente") {
        continue;
      }
      presencas.push({
        aluno_id: linha.aluno.id,
        estado: registro.estado,
        reposicao_pendente:
          registro.estado === "transferencia"
            ? registro.reposicaoPendente
            : false,
      });
    }
    criarChamada.mutate({
      data: novaData,
      conteudo: novoConteudo.trim(),
      observacao: novaObservacao.trim(),
      presencas,
    });
  }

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

  const cabecalhoNova = (
    <div className={styles.novaColuna}>
      <span className={styles.novaTitulo}>Nova chamada</span>
      {erroNova ? (
        <p className={styles.novaErro} role="alert">
          {erroNova}
        </p>
      ) : null}
      <label className={styles.novaCampo}>
        <span>Data *</span>
        <Input
          className={styles.novaEntrada}
          type="date"
          value={novaData}
          max={hoje}
          disabled={criarChamada.isPending}
          aria-label="Data da aula"
          onChange={(evento) => {
            setNovaData(evento.target.value);
            if (erroNova) setErroNova("");
          }}
        />
      </label>
      <label className={styles.novaCampo}>
        <span>Conteúdo</span>
        <Input
          className={styles.novaEntrada}
          value={novoConteudo}
          maxLength={500}
          disabled={criarChamada.isPending}
          placeholder="Assunto da aula"
          aria-label="Conteúdo da aula"
          onChange={(evento) => {
            setNovoConteudo(evento.target.value);
            if (erroNova) setErroNova("");
          }}
        />
      </label>
      <label className={styles.novaCampo}>
        <span>Observação</span>
        <Textarea
          className={`${styles.novaEntrada} ${styles.novaTextarea}`}
          value={novaObservacao}
          rows={2}
          maxLength={500}
          disabled={criarChamada.isPending}
          placeholder="Opcional"
          aria-label="Observação da aula"
          onChange={(evento) => {
            setNovaObservacao(evento.target.value);
            if (erroNova) setErroNova("");
          }}
        />
      </label>
      <div className={styles.novaBotoes}>
        <Button
          size="sm"
          iconLeft={<Icon name="check" />}
          loading={criarChamada.isPending}
          onClick={lancarNovaChamada}
        >
          Lançar chamada
        </Button>
        <Button
          size="sm"
          variant="secondary"
          disabled={criarChamada.isPending}
          onClick={fecharNovaChamada}
        >
          Cancelar
        </Button>
      </div>
      <span className={styles.novaDica}>
        Clique com o botão esquerdo para marcar presença.
      </span>
    </div>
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
            onClick={abrirNovaChamada}
            disabled={
              adicionando || linhas.length === 0 || !materia_atual_id
            }
            aria-expanded={adicionando}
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
              if (adicionando) {
                proximos.delete("nova");
                setAdicionando(false);
                setErroNova("");
                setNovaData("");
                setNovoConteudo("");
                setNovaObservacao("");
                setNovosEstados({});
                criarChamada.reset();
              }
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
      ) : !houveChamada && !adicionando ? (
        <Card>
          <EmptyState
            icon={<Icon name="calendar" size={22} />}
            title={
              materiaAtual
                ? `Nenhuma chamada em ${materiaAtual.nome}`
                : "Nenhuma chamada registrada"
            }
            description="Abra a nova chamada na própria matriz para lançar a primeira aula desta turma."
            action={
              <Button
                iconLeft={<Icon name="calendar" />}
                onClick={abrirNovaChamada}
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
            carregando={salvarPresenca.isPending || criarChamada.isPending}
            permitirCliqueNasCelulas={false}
            focarNovaChamada={adicionando}
            onMudarEstado={(alunoId, chamadaId, estado, reposicaoPendente) =>
              salvarPresenca.mutate({
                alunoId,
                chamadaId,
                estado,
                reposicaoPendente,
              })
            }
            novaChamada={
              adicionando
                ? {
                    cabecalho: cabecalhoNova,
                    celula: (linha: LinhaMatriz) => {
                      const registro = novosEstados[linha.aluno.id];
                      return (
                        <AttendanceCheckbox
                          estado={registro?.estado ?? "ausente"}
                          alunoNome={linha.aluno.nome}
                          data={
                            novaData
                              ? `${formatarData(novaData)} (nova chamada)`
                              : "nova chamada"
                          }
                          reposicaoPendente={
                            registro?.reposicaoPendente ?? false
                          }
                          disabled={criarChamada.isPending}
                          permitirClique
                          onChange={(novo, pendente) =>
                            mudarEstadoNovo(
                              linha.aluno.id,
                              novo,
                              pendente,
                            )
                          }
                        />
                      );
                    },
                  }
                : undefined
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
