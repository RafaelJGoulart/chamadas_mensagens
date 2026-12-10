import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert } from "../../components/base/Alert";
import { Badge } from "../../components/base/Badge";
import { Button } from "../../components/base/Button";
import { Icon } from "../../components/base/Icon";
import { Field } from "../../components/form/Field";
import { Input } from "../../components/form/Input";
import { Card } from "../../components/layout/Card";
import { ConfirmDialog } from "../../components/layout/ConfirmDialog";
import { DataTable } from "../../components/layout/DataTable";
import { EmptyState } from "../../components/layout/EmptyState";
import { Modal } from "../../components/layout/Modal";
import { PageHeader } from "../../components/layout/PageHeader";
import { RowActions } from "../../components/product/RowActions";
import { useApiQuery } from "../../hooks/useApi";
import { useToast } from "../../hooks/useToast";
import { api, ApiError } from "../../lib/api";
import type { Curso } from "../../types/models";
import styles from "./Materias.module.css";

interface MateriaLinha {
  id: number;
  nome: string;
  curso_id: number;
  chamadas: number;
}

export function ListarMateriasPage() {
  const { cursoId } = useParams();
  const navegar = useNavigate();
  const { mostrar } = useToast();
  const cliente = useQueryClient();
  const id = Number(cursoId);

  const curso = useQuery({
    queryKey: ["curso", id],
    queryFn: () =>
      api<{ curso: Curso }>(`/api/cursos/${id}`).then(
        (resposta) => resposta.curso,
      ),
    retry: 0,
  });

  const consulta = useApiQuery<{ materias: MateriaLinha[] }>(
    ["materias", id],
    `/api/materias?curso_id=${id}`,
  );
  const materias = consulta.data?.materias ?? [];

  const [modalAberto, setModalAberto] = useState(false);
  const [emEdicao, setEmEdicao] = useState<MateriaLinha | null>(null);
  const [nome, setNome] = useState("");
  const [paraExcluir, setParaExcluir] = useState<MateriaLinha | null>(null);

  function abrirNova() {
    setEmEdicao(null);
    setNome("");
    setModalAberto(true);
  }

  function abrirEdicao(materia: MateriaLinha) {
    setEmEdicao(materia);
    setNome(materia.nome);
    setModalAberto(true);
  }

  const salvar = useMutation({
    mutationFn: () =>
      api<{ mensagem: string }>(
        emEdicao ? `/api/materias/${emEdicao.id}` : "/api/materias",
        {
          method: emEdicao ? "PATCH" : "POST",
          body: emEdicao
            ? { nome }
            : { curso_id: id, nome },
        },
      ),
    onSuccess: (resposta) => {
      cliente.invalidateQueries({ queryKey: ["materias"] });
      cliente.invalidateQueries({ queryKey: ["chamadas"] });
      mostrar({ mensagem: resposta.mensagem, variant: "success" });
      setModalAberto(false);
    },
  });

  const excluir = useMutation({
    mutationFn: (materia: MateriaLinha) =>
      api<{ mensagem: string }>(`/api/materias/${materia.id}`, {
        method: "DELETE",
      }),
    onSuccess: (resposta) => {
      cliente.invalidateQueries({ queryKey: ["materias"] });
      mostrar({ mensagem: resposta.mensagem, variant: "success" });
      setParaExcluir(null);
    },
    onError: (erro) => {
      mostrar({
        mensagem:
          erro instanceof ApiError
            ? erro.message
            : "Não foi possível excluir a matéria.",
        variant: "danger",
      });
      setParaExcluir(null);
    },
  });

  const erroSalvar = salvar.error instanceof ApiError ? salvar.error : null;

  return (
    <>
      <PageHeader
        trilha={curso.data ? `Cursos · ${curso.data.nome}` : "Cursos"}
        title="Matérias"
        description="Matérias usadas nas chamadas deste curso."
        actions={
          <div className={styles.acoesCabecalho}>
            <Button variant="secondary" onClick={() => navegar("/cursos")}>
              Voltar
            </Button>
            <Button
              iconLeft={<Icon name="plus-circle" />}
              onClick={abrirNova}
            >
              Nova matéria
            </Button>
          </div>
        }
      />

      {curso.isError ? (
        <Card>
          <Alert variant="danger" title="Curso não encontrado">
            {curso.error instanceof ApiError
              ? curso.error.message
              : "Não foi possível carregar o curso."}
          </Alert>
        </Card>
      ) : (
        <Card flush>
          {consulta.isError ? (
            <div className={styles.erro}>
              <Alert variant="danger" title="Não foi possível carregar as matérias">
                {consulta.error instanceof ApiError
                  ? consulta.error.message
                  : "Verifique se o servidor está rodando e tente novamente."}
              </Alert>
            </div>
          ) : (
            <DataTable
              legenda="Lista de matérias do curso"
              linhas={materias}
              chaveLinha={(materia) => materia.id}
              carregando={consulta.isPending}
              colunas={[
                {
                  chave: "nome",
                  cabecalho: "Nome",
                  render: (materia) => <strong>{materia.nome}</strong>,
                },
                {
                  chave: "chamadas",
                  cabecalho: "Chamadas",
                  alinhamento: "center",
                  render: (materia) => (
                    <Badge variant="neutral">{materia.chamadas}</Badge>
                  ),
                },
                {
                  chave: "acoes",
                  cabecalho: "Ações",
                  alinhamento: "right",
                  render: (materia) => (
                    <RowActions
                      alvo={materia.nome}
                      acoes={[
                        {
                          rotulo: "Editar",
                          icone: "edit",
                          onClick: () => abrirEdicao(materia),
                        },
                        {
                          rotulo: "Excluir",
                          icone: "trash-2",
                          perigo: true,
                          onClick: () => setParaExcluir(materia),
                        },
                      ]}
                    />
                  ),
                },
              ]}
              vazio={
                <EmptyState
                  icon={<Icon name="layers" size={22} />}
                  title="Nenhuma matéria cadastrada"
                  description="Cadastre a primeira matéria deste curso."
                  action={
                    <Button
                      iconLeft={<Icon name="plus-circle" />}
                      onClick={abrirNova}
                    >
                      Nova matéria
                    </Button>
                  }
                />
              }
            />
          )}
        </Card>
      )}

      <Modal
        aberto={modalAberto}
        titulo={emEdicao ? "Editar matéria" : "Nova matéria"}
        descricao="A matéria agrupa as chamadas do curso."
        aoFechar={() => setModalAberto(false)}
        acoes={
          <>
            <Button
              variant="secondary"
              onClick={() => setModalAberto(false)}
              disabled={salvar.isPending}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              form="form-materia"
              loading={salvar.isPending}
              disabled={!nome.trim()}
            >
              Salvar matéria
            </Button>
          </>
        }
      >
        <form
          id="form-materia"
          className={styles.formulario}
          onSubmit={(evento) => {
            evento.preventDefault();
            if (nome.trim()) {
              salvar.mutate();
            }
          }}
        >
          {erroSalvar ? (
            <Alert variant="danger" title="Não foi possível salvar">
              {erroSalvar.message}
            </Alert>
          ) : null}

          <Field label="Nome da matéria" htmlFor="materia-nome" required>
            <Input
              id="materia-nome"
              value={nome}
              maxLength={120}
              data-foco-inicial
              onChange={(evento) => setNome(evento.target.value)}
            />
          </Field>
        </form>
      </Modal>

      <ConfirmDialog
        aberto={paraExcluir !== null}
        titulo="Excluir matéria?"
        mensagem={
          paraExcluir
            ? paraExcluir.chamadas > 0
              ? `"${paraExcluir.nome}" tem ${paraExcluir.chamadas} chamada(s) lançada(s). Mova as aulas para outra matéria antes de excluir.`
              : `Remover a matéria "${paraExcluir.nome}"?`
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
