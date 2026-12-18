import { useNavigate } from "react-router-dom";
import { useState } from "react";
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
import type { Aluno } from "../../types/models";
import styles from "./Alunos.module.css";

interface ListaAlunos {
  alunos: Aluno[];
  total: number;
}

function telefones(aluno: Aluno): string[] {
  return [aluno.telefone, aluno.celular, aluno.comercial].filter(
    (valor): valor is string => Boolean(valor),
  );
}

export function ListarAlunosPage() {
  const navegar = useNavigate();
  const { mostrar } = useToast();
  const cliente = useQueryClient();
  const [paraExcluir, setParaExcluir] = useState<Aluno | null>(null);

  const consulta = useApiQuery<ListaAlunos>(["alunos"], "/api/alunos");
  const alunos = consulta.data?.alunos ?? [];

  const busca = useTableFilter(alunos, [
    (aluno) => aluno.nome,
    (aluno) => aluno.responsavel,
    (aluno) => telefones(aluno).join(" "),
  ]);

  const excluir = useMutation({
    mutationFn: (aluno: Aluno) =>
      api<{ mensagem: string }>(`/api/alunos/${aluno.id}`, {
        method: "DELETE",
      }),
    onSuccess: (resposta) => {
      cliente.invalidateQueries({ queryKey: ["alunos"] });
      mostrar({ mensagem: resposta.mensagem, variant: "success" });
      setParaExcluir(null);
    },
    onError: (erro) => {
      mostrar({
        mensagem:
          erro instanceof ApiError
            ? erro.message
            : "Não foi possível excluir o aluno.",
        variant: "danger",
      });
      setParaExcluir(null);
    },
  });

  const contagem =
    busca.busca.trim() === ""
      ? `${busca.total} ${busca.total === 1 ? "aluno" : "alunos"}`
      : busca.filtrados.length === 0
        ? `Nenhum resultado para "${busca.busca}"`
        : `${busca.filtrados.length} resultado(s) para "${busca.busca}"`;

  const semAlunos = alunos.length === 0;
  const semResultado = !semAlunos && busca.filtrados.length === 0;

  return (
    <>
      <PageHeader
        trilha="Alunos"
        title="Alunos"
        description="Cadastro, contatos e acompanhamento pela coordenação."
        actions={
          <Button
            iconLeft={<Icon name="plus-circle" />}
            onClick={() => navegar("/alunos/novo")}
          >
            Novo aluno
          </Button>
        }
      />

      <Card flush>
        <div className={styles.barra}>
          <SearchBar
            valor={busca.busca}
            onChange={busca.definirBusca}
            contagem={contagem}
            placeholder="Pesquisar aluno por nome, responsável ou telefone…"
            label="Pesquisar aluno"
          />
        </div>

        {consulta.isError ? (
          <div className={styles.erro}>
            <Alert variant="danger" title="Não foi possível carregar os alunos">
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
            legenda="Lista de alunos cadastrados"
            linhas={busca.filtrados}
            chaveLinha={(aluno) => aluno.id}
            carregando={consulta.isPending}
            colunas={[
              {
                chave: "nome",
                cabecalho: "Nome",
                render: (aluno) => (
                  <span className={styles.pessoa}>
                    <span className={styles.avatar} aria-hidden="true">
                      {aluno.nome
                        .split(" ")
                        .filter(Boolean)
                        .map((parte) => parte[0])
                        .slice(0, 2)
                        .join("")}
                    </span>
                    <span>
                      <strong>{aluno.nome}</strong>
                      {aluno.flag_coordenacao ? (
                        <span className={styles.marca}>
                          <Icon name="flag" size={12} /> Coordenação
                        </span>
                      ) : null}
                    </span>
                  </span>
                ),
              },
              {
                chave: "telefones",
                cabecalho: "Telefones",
                render: (aluno) => {
                  const lista = telefones(aluno);
                  if (lista.length === 0) {
                    return <span className={styles.traco}>—</span>;
                  }
                  return (
                    <span className={styles.telefones}>
                      {lista.map((telefone) => (
                        <span key={telefone}>{telefone}</span>
                      ))}
                    </span>
                  );
                },
              },
              {
                chave: "responsavel",
                cabecalho: "Responsável",
                render: (aluno) =>
                  aluno.responsavel ?? <span className={styles.traco}>—</span>,
              },
              {
                chave: "situacao",
                cabecalho: "Situação",
                render: (aluno) => (
                  <Badge
                    variant={aluno.status === "ativo" ? "success" : "danger"}
                  >
                    {aluno.status === "ativo" ? "Ativo" : "Inativo"}
                  </Badge>
                ),
              },
              {
                chave: "acoes",
                cabecalho: "Ações",
                alinhamento: "right",
                render: (aluno) => (
                  <RowActions
                    alvo={aluno.nome}
                    acoes={[
                      {
                        rotulo: "Editar",
                        icone: "edit",
                        onClick: () => navegar(`/alunos/${aluno.id}/editar`),
                      },
                      {
                        rotulo: "Excluir",
                        icone: "trash-2",
                        perigo: true,
                        onClick: () => setParaExcluir(aluno),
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
                    semAlunos
                      ? "Nenhum aluno cadastrado ainda"
                      : "Nenhum aluno encontrado"
                  }
                  description={
                    semAlunos
                      ? "Cadastre o primeiro aluno para começar."
                      : "Ajuste a busca para encontrar o aluno."
                  }
                  action={
                    <Button
                      iconLeft={<Icon name="plus-circle" />}
                      onClick={() => navegar("/alunos/novo")}
                    >
                      Novo aluno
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
        titulo="Excluir aluno?"
        mensagem={
          paraExcluir
            ? `Remover "${paraExcluir.nome}" e todos os vínculos (matrículas e presenças)? Esta ação não pode ser desfeita.`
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
