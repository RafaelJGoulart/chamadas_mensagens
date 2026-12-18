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
import { api, ApiError } from "../../services/api";
import styles from "./Matriculas.module.css";

interface LinhaMatricula {
  id: number;
  aluno_id: number;
  turma_id: number;
  aluno_nome: string;
  turma_nome: string;
  ativa: boolean;
}

interface ListaMatriculas {
  matriculas: LinhaMatricula[];
  total: number;
}

export function ListarMatriculasPage() {
  const navegar = useNavigate();
  const { mostrar } = useToast();
  const cliente = useQueryClient();
  const [paraExcluir, setParaExcluir] = useState<LinhaMatricula | null>(null);

  const consulta = useApiQuery<ListaMatriculas>(["matriculas"], "/api/matriculas");
  const matriculas = consulta.data?.matriculas ?? [];

  const busca = useTableFilter(matriculas, [
    (m) => m.aluno_nome,
    (m) => m.turma_nome,
  ]);

  const excluir = useMutation({
    mutationFn: (matricula: LinhaMatricula) =>
      api<{ mensagem: string }>(`/api/matriculas/${matricula.id}`, {
        method: "DELETE",
      }),
    onSuccess: (resposta) => {
      cliente.invalidateQueries({ queryKey: ["matriculas"] });
      mostrar({ mensagem: resposta.mensagem, variant: "success" });
      setParaExcluir(null);
    },
    onError: (erro) => {
      mostrar({
        mensagem:
          erro instanceof ApiError
            ? erro.message
            : "Não foi possível excluir a matrícula.",
        variant: "danger",
      });
      setParaExcluir(null);
    },
  });

  const contagem =
    busca.busca.trim() === ""
      ? `${busca.total} ${busca.total === 1 ? "matrícula" : "matrículas"}`
      : busca.filtrados.length === 0
        ? `Nenhum resultado para "${busca.busca}"`
        : `${busca.filtrados.length} resultado(s) para "${busca.busca}"`;

  const semMatriculas = matriculas.length === 0;
  const semResultado = !semMatriculas && busca.filtrados.length === 0;

  return (
    <>
      <PageHeader
        trilha="Matrículas"
        title="Matrículas"
        description="Cadastro de alunos nas turmas."
        actions={
          <Button
            iconLeft={<Icon name="plus-circle" />}
            onClick={() => navegar("/matriculas/nova")}
          >
            Nova matrícula
          </Button>
        }
      />

      <Card flush>
        <div className={styles.barra}>
          <SearchBar
            valor={busca.busca}
            onChange={busca.definirBusca}
            contagem={contagem}
            placeholder="Pesquisar matrícula por aluno ou turma…"
            label="Pesquisar matrícula"
          />
        </div>

        {consulta.isError ? (
          <div className={styles.erro}>
            <Alert variant="danger" title="Não foi possível carregar as matrículas">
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
            legenda="Lista de matrículas cadastradas"
            linhas={busca.filtrados}
            chaveLinha={(m) => m.id}
            carregando={consulta.isPending}
            colunas={[
              {
                chave: "aluno",
                cabecalho: "Aluno",
                render: (matricula) => (
                  <strong>{matricula.aluno_nome ?? "—"}</strong>
                ),
              },
              {
                chave: "turma",
                cabecalho: "Turma",
                render: (matricula) => (
                  <strong>{matricula.turma_nome ?? "—"}</strong>
                ),
              },
              {
                chave: "situacao",
                cabecalho: "Situação",
                render: (matricula) => (
                  <Badge
                    variant={matricula.ativa ? "success" : "neutral"}
                  >
                    {matricula.ativa ? "Ativa" : "Inativa"}
                  </Badge>
                ),
              },
              {
                chave: "acoes",
                cabecalho: "Ações",
                alinhamento: "right",
                render: (matricula) => (
                  <RowActions
                    alvo={matricula.aluno_nome ?? "—"}
                    acoes={[
                      {
                        rotulo: "Editar",
                        icone: "edit",
                        onClick: () => navegar(`/matriculas/${matricula.id}/editar`),
                      },
                      {
                        rotulo: "Excluir",
                        icone: "trash-2",
                        perigo: true,
                        onClick: () => setParaExcluir(matricula),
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
                  icon={<Icon name="users" size={22} />}
                  title={
                    semMatriculas
                      ? "Nenhuma matrícula cadastrada ainda"
                      : "Nenhuma matrícula encontrada"
                  }
                  description={
                    semMatriculas
                      ? "Cadastre a primeira matrícula para começar."
                      : "Ajuste a busca para encontrar a matrícula."
                  }
                  action={
                    <Button
                      iconLeft={<Icon name="plus-circle" />}
                      onClick={() => navegar("/matriculas/nova")}
                    >
                      Nova matrícula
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
        titulo="Excluir matrícula?"
        mensagem={
          paraExcluir
            ? `Remover o vínculo entre "${paraExcluir.aluno_nome}" e "${paraExcluir.turma_nome}"? Esta ação não pode ser desfeita.`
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
