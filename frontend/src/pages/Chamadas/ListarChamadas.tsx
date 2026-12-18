import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Alert } from "../../components/base/Alert";
import { Button } from "../../components/base/Button";
import { Icon } from "../../components/base/Icon";
import { Card } from "../../components/layout/Card";
import { ConfirmDialog } from "../../components/layout/ConfirmDialog";
import { DataTable } from "../../components/layout/DataTable";
import { EmptyState } from "../../components/layout/EmptyState";
import { PageHeader } from "../../components/layout/PageHeader";
import { RowActions } from "../../components/product/RowActions";
import { SearchBar } from "../../components/product/SearchBar";
import { useApiQuery } from "../../hooks/useApi";
import { useTableFilter } from "../../hooks/useTableFilter";
import { useToast } from "../../hooks/useToast";
import { api, ApiError } from "../../services/api";
import styles from "./Chamadas.module.css";

interface ChamadaLinha {
  id: number;
  data: string;
  materia_id: number | null;
  materia_nome: string;
  turma_id: number;
  turma_nome: string;
  conteudo: string;
  observacao: string;
  total_presencas: number;
}

function formatarData(iso: string) {
  const [ano, mes, dia] = iso.split("-");
  return dia && mes && ano ? `${dia}/${mes}/${ano}` : iso;
}

interface ListaChamadas {
  chamadas: ChamadaLinha[];
  total: number;
}

export function ListarChamadasPage() {
  const navegar = useNavigate();
  const { mostrar } = useToast();
  const cliente = useQueryClient();
  const [paraExcluir, setParaExcluir] = useState<ChamadaLinha | null>(null);

  const consulta = useApiQuery<ListaChamadas>(["chamadas"], "/api/chamadas");
  const chamadas = consulta.data?.chamadas ?? [];

  const busca = useTableFilter(chamadas, [
    (c) => c.data,
    (c) => c.materia_nome,
    (c) => c.turma_nome,
  ]);

  const excluir = useMutation({
    mutationFn: (chamada: ChamadaLinha) =>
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

  const contagem =
    busca.busca.trim() === ""
      ? `${busca.total} ${busca.total === 1 ? "chamada" : "chamadas"}`
      : busca.filtrados.length === 0
        ? `Nenhum resultado para "${busca.busca}"`
        : `${busca.filtrados.length} resultado(s) para "${busca.busca}"`;

  const chamadasVazias = chamadas.length === 0;
  const semResultado = !chamadasVazias && busca.filtrados.length === 0;

  return (
    <>
      <PageHeader
        trilha="Chamadas"
        title="Chamadas"
        description="Lançamento e histórico de chamadas por turma."
        actions={
          <Button
            iconLeft={<Icon name="plus-circle" />}
            onClick={() => navegar("/chamadas/nova")}
          >
            Nova chamada
          </Button>
        }
      />

      <Card flush>
        <div className={styles.barra}>
          <SearchBar
            valor={busca.busca}
            onChange={busca.definirBusca}
            contagem={contagem}
            placeholder="Pesquisar por data, turma ou matéria…"
            label="Pesquisar chamada"
          />
        </div>

        {consulta.isError ? (
          <div className={styles.erro}>
            <Alert variant="danger" title="Não foi possível carregar as chamadas">
              {consulta.error instanceof ApiError
                ? consulta.error.message
                : "Verifique se o servidor está rodando e tente novamente."}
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
            legenda="Histórico de lançamentos de chamada"
            linhas={busca.filtrados}
            chaveLinha={(c) => c.id}
            carregando={consulta.isPending}
            colunas={[
              {
                chave: "data",
                cabecalho: "Data",
                render: (chamada) => (
                  <strong>{formatarData(chamada.data)}</strong>
                ),
              },
              {
                chave: "materia",
                cabecalho: "Matéria",
                render: (chamada) => (
                  <span>{chamada.materia_nome || "—"}</span>
                ),
              },
              {
                chave: "turma",
                cabecalho: "Turma",
                render: (chamada) => (
                  <span>{chamada.turma_nome || "—"}</span>
                ),
              },
              {
                chave: "conteudo",
                cabecalho: "Conteúdo",
                render: (chamada) => (
                  <span>{chamada.conteudo || "—"}</span>
                ),
              },
              {
                chave: "acoes",
                cabecalho: "Ações",
                alinhamento: "right",
                render: (chamada) => (
                  <RowActions
                    alvo={`${formatarData(chamada.data)} — ${chamada.turma_nome}`}
                    acoes={[
                      {
                        rotulo: "Abrir turma",
                        icone: "calendar",
                        onClick: () =>
                          navegar(
                            `/chamadas/turma/${chamada.turma_id}${
                              chamada.materia_id
                                ? `?materia=${chamada.materia_id}`
                                : ""
                            }`,
                          ),
                      },
                      {
                        rotulo: "Excluir",
                        icone: "trash-2",
                        perigo: true,
                        onClick: () => setParaExcluir(chamada),
                      },
                    ]}
                  />
                ),
              },
            ]}
            vazio={
              semResultado ? (
                <EmptyState
                  icon={<Icon name="search" size={22} />}
                  title={`Nenhum resultado para "${busca.busca}"`}
                  description="Tente outro termo ou limpe a busca."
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
                  icon={<Icon name="book-open" size={22} />}
                  title={
                    chamadasVazias
                      ? "Nenhuma chamada lançada ainda"
                      : "Nenhuma chamada encontrada"
                  }
                  description={
                    chamadasVazias
                      ? "Cadastre a primeira chamada para começar."
                      : "Ajuste a busca para encontrar a chamada."
                  }
                  action={
                    <Button
                      iconLeft={<Icon name="plus-circle" />}
                      onClick={() => navegar("/chamadas/nova")}
                    >
                      Nova chamada
                    </Button>
                  }
                />
              )
            }
          />
        )}
      </Card>

      <ConfirmDialog
        aberto={paraExcluir !== null}
        titulo="Excluir chamada?"
        mensagem={
          paraExcluir
            ? `Excluir lançamento de chamada de ${formatarData(
                paraExcluir.data,
              )} — ${paraExcluir.materia_nome || "—"}?`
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
