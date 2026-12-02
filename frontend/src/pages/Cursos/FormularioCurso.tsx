import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert } from "../../components/base/Alert";
import { Button } from "../../components/base/Button";
import { Icon } from "../../components/base/Icon";
import { Field } from "../../components/form/Field";
import { Input } from "../../components/form/Input";
import { Textarea } from "../../components/form/Textarea";
import { Card } from "../../components/layout/Card";
import { PageHeader } from "../../components/layout/PageHeader";
import { useToast } from "../../hooks/useToast";
import { api, ApiError } from "../../lib/api";
import type { Curso } from "../../types/models";
import styles from "./Cursos.module.css";

interface RespostaCurso {
  curso: Curso;
  mensagem?: string;
}

interface DadosFormulario {
  nome: string;
  descricao: string;
}

const VAZIO: DadosFormulario = { nome: "", descricao: "" };

export function FormularioCursoPage() {
  const { id } = useParams();
  const editando = Boolean(id);
  const navegar = useNavigate();
  const { mostrar } = useToast();
  const cliente = useQueryClient();
  const [dados, setDados] = useState<DadosFormulario>(VAZIO);

  const curso = useQuery({
    queryKey: ["curso", id],
    queryFn: () =>
      api<{ curso: Curso }>(`/api/cursos/${id}`).then(
        (resposta) => resposta.curso,
      ),
    enabled: editando,
    retry: 0,
  });

  useEffect(() => {
    if (!curso.data) {
      return;
    }
    setDados({
      nome: curso.data.nome,
      descricao: curso.data.descricao ?? "",
    });
  }, [curso.data]);

  const salvar = useMutation({
    mutationFn: (formulario: DadosFormulario) =>
      api<RespostaCurso>(editando ? `/api/cursos/${id}` : "/api/cursos", {
        method: editando ? "PATCH" : "POST",
        body: {
          nome: formulario.nome,
          descricao: formulario.descricao,
        },
      }),
    onSuccess: (resposta) => {
      cliente.invalidateQueries({ queryKey: ["cursos"] });
      if (id) {
        cliente.invalidateQueries({ queryKey: ["curso", id] });
      }
      mostrar({
        mensagem: resposta.mensagem ?? "Curso salvo.",
        variant: "success",
      });
      navegar("/cursos");
    },
  });

  function alterar<K extends keyof DadosFormulario>(
    campo: K,
    valor: DadosFormulario[K],
  ) {
    setDados((atuais) => ({ ...atuais, [campo]: valor }));
  }

  const erro = salvar.error instanceof ApiError ? salvar.error : null;
  const erroNome = erro?.campos.nome;

  const titulo = editando ? "Editar curso" : "Novo curso";

  if (editando && curso.isPending) {
    return (
      <>
        <PageHeader trilha="Cursos" title={titulo} />
        <Card>
          <p className={styles.carregando} role="status">
            Carregando curso…
          </p>
        </Card>
      </>
    );
  }

  if (editando && curso.isError) {
    return (
      <>
        <PageHeader trilha="Cursos" title={titulo} />
        <Card>
          <Alert variant="danger" title="Curso não encontrado">
            {curso.error instanceof ApiError
              ? curso.error.message
              : "Não foi possível carregar o curso."}
          </Alert>
          <div className={styles.acoesFormulario}>
            <Button variant="secondary" onClick={() => navegar("/cursos")}>
              Voltar para a lista
            </Button>
          </div>
        </Card>
      </>
    );
  }

  return (
    <>
      <PageHeader
        trilha="Cursos"
        title={titulo}
        description={
          editando
            ? "Atualize o nome ou a descrição do curso."
            : "Depois de salvar, cadastre as matérias e as turmas deste curso."
        }
        actions={
          <>
            {editando ? (
              <Button
                variant="secondary"
                iconLeft={<Icon name="layers" />}
                onClick={() =>
                  window.location.assign(`/cursos/${id}/materias`)
                }
              >
                Matérias
              </Button>
            ) : null}
            <Button
              variant="secondary"
              iconLeft={<Icon name="arrow-left" />}
              onClick={() => navegar("/cursos")}
            >
              Voltar
            </Button>
          </>
        }
      />

      <Card>
        <form
          className={styles.formulario}
          onSubmit={(evento) => {
            evento.preventDefault();
            salvar.mutate(dados);
          }}
        >
          {erro ? (
            <Alert variant="danger" title="Não foi possível salvar">
              {erro.message}
            </Alert>
          ) : null}

          <Field
            label="Nome"
            htmlFor="curso-nome"
            required
            error={erroNome}
            hint="O nome precisa ser único."
          >
            <Input
              id="curso-nome"
              value={dados.nome}
              maxLength={120}
              required
              autoFocus
              invalid={Boolean(erroNome)}
              aria-describedby={
                erroNome ? "curso-nome-erro" : "curso-nome-dica"
              }
              onChange={(evento) => alterar("nome", evento.target.value)}
            />
          </Field>

          <Field label="Descrição" htmlFor="curso-descricao">
            <Textarea
              id="curso-descricao"
              value={dados.descricao}
              rows={4}
              placeholder="Opcional"
              onChange={(evento) => alterar("descricao", evento.target.value)}
            />
          </Field>

          {!editando ? (
            <p className={styles.dica}>
              Todo curso nasce com a matéria <strong>Neutra</strong>, usada
              para agrupar chamadas antigas. As demais matérias são cadastradas
              em <strong>Matérias</strong>.
            </p>
          ) : null}

          <div className={styles.acoesFormulario}>
            <Button
              type="submit"
              iconLeft={<Icon name="check" />}
              loading={salvar.isPending}
            >
              Salvar
            </Button>
            <Button
              variant="secondary"
              onClick={() => navegar("/cursos")}
              disabled={salvar.isPending}
            >
              Cancelar
            </Button>
          </div>
        </form>
      </Card>
    </>
  );
}
