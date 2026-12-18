import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert } from "../../components/base/Alert";
import { Button } from "../../components/base/Button";
import { Icon } from "../../components/base/Icon";
import { Card } from "../../components/layout/Card";
import { Checkbox } from "../../components/form/Checkbox";
import { Field } from "../../components/form/Field";
import { Select } from "../../components/form/Select";
import { PageHeader } from "../../components/layout/PageHeader";
import { useToast } from "../../hooks/useToast";
import { api, ApiError } from "../../services/api";
import type { Aluno, TurmaOpcao } from "../../types/models";
import styles from "./Matriculas.module.css";

interface Matricula {
  id: number;
  aluno_id: number;
  turma_id: number;
  ativa: boolean;
}

interface RespostaMatricula {
  matricula: Matricula;
  mensagem?: string;
}

interface DadosFormulario {
  aluno_id: string;
  turma_id: string;
  ativa: boolean;
}

const VAZIO: DadosFormulario = { aluno_id: "", turma_id: "", ativa: true };

export function FormularioMatriculaPage() {
  const { id } = useParams();
  const editando = Boolean(id);
  const navegar = useNavigate();
  const { mostrar } = useToast();
  const cliente = useQueryClient();
  const [dados, setDados] = useState<DadosFormulario>(VAZIO);

  const matricula = useQuery({
    queryKey: ["matricula", id],
    queryFn: () =>
      api<{ matricula: Matricula }>(`/api/matriculas/${id}`).then(
        (resposta) => resposta.matricula,
      ),
    enabled: editando,
    retry: 0,
  });

  const alunos = useQuery({
    queryKey: ["alunos", "ativos"],
    queryFn: () =>
      api<{ alunos: Aluno[] }>("/api/alunos?status=ativo").then(
        (resposta) => resposta.alunos,
      ),
  });

  const turmas = useQuery({
    queryKey: ["turmas", "ativas"],
    queryFn: () =>
      api<{ turmas: TurmaOpcao[] }>("/api/turmas?ativa=1").then(
        (resposta) => resposta.turmas,
      ),
  });

  useEffect(() => {
    if (!matricula.data) {
      return;
    }
    setDados({
      aluno_id: String(matricula.data.aluno_id),
      turma_id: String(matricula.data.turma_id),
      ativa: matricula.data.ativa,
    });
  }, [matricula.data]);

  const salvar = useMutation({
    mutationFn: (formulario: DadosFormulario) =>
      api<RespostaMatricula>(
        editando ? `/api/matriculas/${id}` : "/api/matriculas",
        {
          method: editando ? "PATCH" : "POST",
          body: {
            aluno_id: Number(formulario.aluno_id),
            turma_id: Number(formulario.turma_id),
            ativa: formulario.ativa,
          },
        },
      ),
    onSuccess: (resposta) => {
      cliente.invalidateQueries({ queryKey: ["matriculas"] });
      if (id) {
        cliente.invalidateQueries({ queryKey: ["matricula", id] });
      }
      mostrar({
        mensagem: resposta.mensagem ?? "Matrícula salva.",
        variant: "success",
      });
      navegar("/matriculas");
    },
  });

  function alterar<K extends keyof DadosFormulario>(
    campo: K,
    valor: DadosFormulario[K],
  ) {
    setDados((atuais) => ({ ...atuais, [campo]: valor }));
  }

  const erro = salvar.error instanceof ApiError ? salvar.error : null;
  const erroAluno = erro?.campos?.aluno_id;
  const erroTurma = erro?.campos?.turma_id;

  const titulo = editando ? "Editar matrícula" : "Nova matrícula";

  if (editando && matricula.isPending) {
    return (
      <>
        <PageHeader trilha="Matrículas" title={titulo} />
        <Card>
          <p className={styles.carregando} role="status">
            Carregando matrícula…
          </p>
        </Card>
      </>
    );
  }

  if (editando && matricula.isError) {
    return (
      <>
        <PageHeader trilha="Matrículas" title={titulo} />
        <Card>
          <Alert variant="danger" title="Matrícula não encontrada">
            {matricula.error instanceof ApiError
              ? matricula.error.message
              : "Não foi possível carregar a matrícula."}
          </Alert>
          <div className={styles.acoesFormulario}>
            <Button variant="secondary" onClick={() => navegar("/matriculas")}>
              Voltar para a lista
            </Button>
          </div>
        </Card>
      </>
    );
  }

  const listaAlunos = alunos.data ?? [];
  const listaTurmas = turmas.data ?? [];

  return (
    <>
      <PageHeader
        trilha="Matrículas"
        title={titulo}
        description={
          editando
            ? "Atualize o aluno, a turma ou a situação da matrícula."
            : "Matricule um aluno em uma turma. O aluno entrará com ausência em todas as chamadas anteriores da turma."
        }
        actions={
          <Button
            variant="secondary"
            iconLeft={<Icon name="arrow-left" />}
            onClick={() => navegar("/matriculas")}
          >
            Voltar
          </Button>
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

          {alunos.isError ? (
            <Alert variant="danger" title="Alunos indisponíveis">
              Não foi possível carregar os alunos. Tente novamente em instantes.
            </Alert>
          ) : null}

          {turmas.isError ? (
            <Alert variant="danger" title="Turmas indisponíveis">
              Não foi possível carregar as turmas. Tente novamente em instantes.
            </Alert>
          ) : null}

          <Field
            label="Aluno"
            htmlFor="matricula-aluno"
            required
            error={erroAluno}
          >
            <Select
              id="matricula-aluno"
              value={dados.aluno_id}
              required
              autoFocus={!editando}
              disabled={salvar.isPending || alunos.isPending}
              invalid={Boolean(erroAluno)}
              aria-describedby={
                erroAluno ? "matricula-aluno-erro" : undefined
              }
              onChange={(evento) => alterar("aluno_id", evento.target.value)}
            >
              <option value="">
                {alunos.isPending ? "Carregando…" : "Selecione um aluno"}
              </option>
              {listaAlunos.map((aluno) => (
                <option key={aluno.id} value={aluno.id}>
                  {aluno.nome}
                </option>
              ))}
            </Select>
          </Field>

          <Field
            label="Turma"
            htmlFor="matricula-turma"
            required
            error={erroTurma}
          >
            <Select
              id="matricula-turma"
              value={dados.turma_id}
              required
              disabled={salvar.isPending || turmas.isPending}
              invalid={Boolean(erroTurma)}
              aria-describedby={
                erroTurma ? "matricula-turma-erro" : undefined
              }
              onChange={(evento) => alterar("turma_id", evento.target.value)}
            >
              <option value="">
                {turmas.isPending ? "Carregando…" : "Selecione uma turma"}
              </option>
              {listaTurmas.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nome} {t.curso ? `(${t.curso.nome})` : ""}
                </option>
              ))}
            </Select>
          </Field>

          <div className={styles.marcacao}>
            <Checkbox
              id="matricula-ativa"
              label="Matrícula ativa"
              hint="Matrículas inativas continuam visíveis, mas não aparecem nas opções."
              checked={dados.ativa}
              onChange={(evento) => alterar("ativa", evento.target.checked)}
            />
          </div>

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
              onClick={() => navegar("/matriculas")}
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
