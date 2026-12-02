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
import type { Curso } from "../../types/models";
import styles from "./Cursos.module.css";

interface ListaCursos {
  cursos: Curso[];
}

export function ListarCursosPage() {
  const navegar = useNavigate();
  const { mostrar } = useToast();
  const cliente = useQueryClient();
  const [paraExcluir, setParaExcluir] = useState<Curso | null>(null);

  const consulta = useApiQuery<ListaCursos>(["cursos"], "/api/cursos");
  const cursos = consulta.data?.cursos ?? [];

  const busca = useTableFilter(cursos, [
    (curso) => curso.nome,
    (curso) => curso.descricao,
  ]);

  const excluir = useMutation({
    mutationFn: (curso: Curso) =>
      api<{ mensagem: string }>(`/api/cursos/${curso.id}`, {
        method: "DELETE",
      }),
    onSuccess: (resposta) => {
      cliente.invalidateQueries({ queryKey: ["cursos"] });
      cliente.invalidateQueries({ queryKey: ["turmas"] });
      mostrar({ mensagem: resposta.mensagem, variant: "success" });
      setParaExcluir(null);
    },
    onError: (erro) => {
      mostrar({
        mensagem:
          erro instanceof ApiError
            ? erro.message
            : "Não foi possível excluir o curso.",
        variant: "danger",
      });
      setParaExcluir(null);
    },
  });

  const contagem =
    busca.busca.trim() === ""
      ? `${busca.total} ${busca.total === 1 ? "curso" : "cursos"}`
      : busca.filtrados.length === 0
        ? `Nenhum resultado para "${busca.busca}"`
        : `${busca.filtrados.length} resultado(s) para "${busca.busca}"`;

  const semCursos = cursos.length === 0;
  const semResultado = !semCursos && busca.filtrados.length === 0;

  return (
    <>
      <PageHeader
        trilha="Cursos"
        title="Cursos"
        description="Cada curso tem suas próprias matérias e turmas."
        actions={
          <Button
            iconLeft={<Icon name="plus-circle" />}
            onClick={() => navegar("/cursos/novo")}
          >
            Novo curso
          </Button>
        }
      />

      <Card flush>
        <div className={styles.barra}>
          <SearchBar
            valor={busca.busca}
            onChange={busca.definirBusca}
            contagem={contagem}
            placeholder="Pesquisar curso por nome ou descrição…"
            label="Pesquisar curso"
          />
        </div>

        {consulta.isError ? (
          <div className={styles.erro}>
            <Alert variant="danger" title="Não foi possível carregar os cursos">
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
            legenda="Lista de cursos cadastrados"
            linhas={busca.filtrados}
            chaveLinha={(curso) => curso.id}
            carregando={consulta.isPending}
            colunas={[
              {
                chave: "nome",
                cabecalho: "Nome",
                render: (curso) => (
                  <strong className={styles.nome}>{curso.nome}</strong>
                ),
              },
              {
                chave: "descricao",
                cabecalho: "Descrição",
                render: (curso) =>
                  curso.descricao ? (
                    <span className={styles.descricao}>{curso.descricao}</span>
                  ) : (
                    <span className={styles.traco}>—</span>
                  ),
              },
              {
                chave: "turmas",
                cabecalho: "Turmas",
                alinhamento: "center",
                render: (curso) => (
                  <Badge variant="neutral">{curso.turmas}</Badge>
                ),
              },
              {
                chave: "acoes",
                cabecalho: "Ações",
                alinhamento: "right",
                render: (curso) => (
                  <RowActions
                    alvo={curso.nome}
                    acoes={[
                      {
                        rotulo: "Matérias",
                        icone: "layers",
                        onClick: () =>
                          window.location.assign(
                            `/cursos/${curso.id}/materias`,
                          ),
                      },
                      {
                        rotulo: "Editar",
                        icone: "edit",
                        onClick: () => navegar(`/cursos/${curso.id}/editar`),
                      },
                      {
                        rotulo: "Excluir",
                        icone: "trash-2",
                        perigo: true,
                        onClick: () => setParaExcluir(curso),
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
                    semCursos
                      ? "Nenhum curso cadastrado ainda"
                      : "Nenhum curso encontrado"
                  }
                  description={
                    semCursos
                      ? "Cadastre o primeiro curso para começar."
                      : "Ajuste a busca para encontrar o curso."
                  }
                  action={
                    <Button
                      iconLeft={<Icon name="plus-circle" />}
                      onClick={() => navegar("/cursos/novo")}
                    >
                      Novo curso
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
        titulo="Excluir curso?"
        mensagem={
          paraExcluir
            ? `Remover "${paraExcluir.nome}" e todas as turmas, matérias e chamadas vinculadas? Esta ação não pode ser desfeita.`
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
