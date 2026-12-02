import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Alert } from "../../components/base/Alert";
import { Badge } from "../../components/base/Badge";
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
import { api, ApiError } from "../../lib/api";
import { formatarHorario, nomeDia } from "../../lib/formatacao";
import type { TurmaOpcao } from "../../types/models";
import styles from "./Turmas.module.css";

interface ListaTurmas {
  turmas: TurmaOpcao[];
}

export function ListarTurmasPage() {
  const navegar = useNavigate();
  const { mostrar } = useToast();
  const cliente = useQueryClient();
  const [paraExcluir, setParaExcluir] = useState<TurmaOpcao | null>(null);

  const consulta = useApiQuery<ListaTurmas>(["turmas"], "/api/turmas");
  const turmas = consulta.data?.turmas ?? [];

  const busca = useTableFilter(turmas, [
    (turma) => turma.nome,
    (turma) => turma.curso?.nome,
    (turma) => nomeDia(turma.dia_semana),
  ]);

  const excluir = useMutation({
    mutationFn: (turma: TurmaOpcao) =>
      api<{ mensagem: string }>(`/api/turmas/${turma.id}`, {
        method: "DELETE",
      }),
    onSuccess: (resposta) => {
      cliente.invalidateQueries({ queryKey: ["turmas"] });
      mostrar({ mensagem: resposta.mensagem, variant: "success" });
      setParaExcluir(null);
    },
    onError: (erro) => {
      mostrar({
        mensagem:
          erro instanceof ApiError
            ? erro.message
            : "Não foi possível excluir a turma.",
        variant: "danger",
      });
      setParaExcluir(null);
    },
  });

  const contagem =
    busca.busca.trim() === ""
      ? `${busca.total} ${busca.total === 1 ? "turma" : "turmas"}`
      : busca.filtrados.length === 0
        ? `Nenhum resultado para "${busca.busca}"`
        : `${busca.filtrados.length} resultado(s) para "${busca.busca}"`;

  const semTurmas = turmas.length === 0;
  const semResultado = !semTurmas && busca.filtrados.length === 0;

  return (
    <>
      <PageHeader
        trilha="Turmas"
        title="Turmas"
        description="Cursos, horários e situação das turmas."
        actions={
          <Button
            iconLeft={<Icon name="plus-circle" />}
            onClick={() => navegar("/turmas/nova")}
          >
            Nova turma
          </Button>
        }
      />

      <Card flush>
        <div className={styles.barra}>
          <SearchBar
            valor={busca.busca}
            onChange={busca.definirBusca}
            contagem={contagem}
            placeholder="Pesquisar turma por nome, curso ou dia…"
            label="Pesquisar turma"
          />
        </div>

        {consulta.isError ? (
          <div className={styles.erro}>
            <Alert variant="danger" title="Não foi possível carregar as turmas">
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
            legenda="Lista de turmas cadastradas"
            linhas={busca.filtrados}
            chaveLinha={(turma) => turma.id}
            carregando={consulta.isPending}
            colunas={[
              {
                chave: "nome",
                cabecalho: "Nome",
                render: (turma) => (
                  <strong className={styles.nome}>{turma.nome}</strong>
                ),
              },
              {
                chave: "curso",
                cabecalho: "Curso",
                render: (turma) =>
                  turma.curso?.nome ?? <span className={styles.traco}>—</span>,
              },
              {
                chave: "dia",
                cabecalho: "Dia",
                render: (turma) => nomeDia(turma.dia_semana),
              },
              {
                chave: "horario",
                cabecalho: "Horário",
                render: (turma) =>
                  formatarHorario(turma.horario_inicio, turma.horario_fim),
              },
              {
                chave: "alunos",
                cabecalho: "Alunos",
                alinhamento: "center",
                render: (turma) => (
                  <Badge variant="neutral">{turma.alunos ?? 0}</Badge>
                ),
              },
              {
                chave: "situacao",
                cabecalho: "Situação",
                render: (turma) => (
                  <Badge variant={turma.ativa ? "success" : "neutral"}>
                    {turma.ativa ? "Ativa" : "Inativa"}
                  </Badge>
                ),
              },
              {
                chave: "acoes",
                cabecalho: "Ações",
                alinhamento: "right",
                render: (turma) => (
                  <RowActions
                    alvo={turma.nome}
                    acoes={[
                      {
                        rotulo: "Chamadas",
                        icone: "calendar",
                        onClick: () =>
                          window.location.assign(
                            `/chamadas/turma/${turma.id}`,
                          ),
                      },
                      {
                        rotulo: "Editar",
                        icone: "edit",
                        onClick: () => navegar(`/turmas/${turma.id}/editar`),
                      },
                      {
                        rotulo: "Excluir",
                        icone: "trash-2",
                        perigo: true,
                        onClick: () => setParaExcluir(turma),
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
                  icon={<Icon name="book-open" size={22} />}
                  title={
                    semTurmas
                      ? "Nenhuma turma cadastrada ainda"
                      : "Nenhuma turma encontrada"
                  }
                  description={
                    semTurmas
                      ? "Cadastre a primeira turma para começar."
                      : "Ajuste a busca para encontrar a turma."
                  }
                  action={
                    <Button
                      iconLeft={<Icon name="plus-circle" />}
                      onClick={() => navegar("/turmas/nova")}
                    >
                      Nova turma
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
        titulo="Excluir turma?"
        mensagem={
          paraExcluir
            ? `Remover "${paraExcluir.nome}" e todos os vínculos (matrículas e chamadas)? Esta ação não pode ser desfeita.`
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
