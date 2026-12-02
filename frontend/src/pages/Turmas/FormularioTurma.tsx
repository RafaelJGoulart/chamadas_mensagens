import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert } from "../../components/base/Alert";
import { Button } from "../../components/base/Button";
import { Icon } from "../../components/base/Icon";
import { Checkbox } from "../../components/form/Checkbox";
import { Field } from "../../components/form/Field";
import { Input } from "../../components/form/Input";
import { Select } from "../../components/form/Select";
import { Card } from "../../components/layout/Card";
import { PageHeader } from "../../components/layout/PageHeader";
import { useApiQuery } from "../../hooks/useApi";
import { useToast } from "../../hooks/useToast";
import { api, ApiError } from "../../lib/api";
import { nomeDia } from "../../lib/formatacao";
import type { CursoOpcao, TurmaOpcao } from "../../types/models";
import styles from "./Turmas.module.css";

interface RespostaTurma {
  turma: TurmaOpcao;
  mensagem?: string;
}

interface OpcoesApi {
  dias_semana: string[];
}

interface DadosFormulario {
  curso_id: string;
  nome: string;
  dia_semana: string;
  horario_inicio: string;
  horario_fim: string;
  ativa: boolean;
}

const VAZIO: DadosFormulario = {
  curso_id: "",
  nome: "",
  dia_semana: "",
  horario_inicio: "",
  horario_fim: "",
  ativa: true,
};

export function FormularioTurmaPage() {
  const { id } = useParams();
  const editando = Boolean(id);
  const navegar = useNavigate();
  const { mostrar } = useToast();
  const cliente = useQueryClient();
  const [dados, setDados] = useState<DadosFormulario>(VAZIO);

  const turma = useQuery({
    queryKey: ["turma", id],
    queryFn: () =>
      api<{ turma: TurmaOpcao }>(`/api/turmas/${id}`).then(
        (resposta) => resposta.turma,
      ),
    enabled: editando,
    retry: 0,
  });

  const cursos = useApiQuery<{ cursos: CursoOpcao[] }>(
    ["cursos"],
    "/api/cursos",
  );
  const opcoes = useApiQuery<OpcoesApi>(["opcoes"], "/api/opcoes");

  useEffect(() => {
    if (!turma.data) {
      return;
    }
    setDados({
      curso_id: turma.data.curso ? String(turma.data.curso.id) : "",
      nome: turma.data.nome,
      dia_semana: turma.data.dia_semana,
      horario_inicio: turma.data.horario_inicio ?? "",
      horario_fim: turma.data.horario_fim ?? "",
      ativa: turma.data.ativa,
    });
  }, [turma.data]);

  const salvar = useMutation({
    mutationFn: (formulario: DadosFormulario) =>
      api<RespostaTurma>(editando ? `/api/turmas/${id}` : "/api/turmas", {
        method: editando ? "PATCH" : "POST",
        body: {
          curso_id: Number(formulario.curso_id),
          nome: formulario.nome,
          dia_semana: formulario.dia_semana,
          horario_inicio: formulario.horario_inicio,
          horario_fim: formulario.horario_fim,
          ativa: formulario.ativa,
        },
      }),
    onSuccess: (resposta) => {
      cliente.invalidateQueries({ queryKey: ["turmas"] });
      if (id) {
        cliente.invalidateQueries({ queryKey: ["turma", id] });
      }
      mostrar({
        mensagem: resposta.mensagem ?? "Turma salva.",
        variant: "success",
      });
      navegar("/turmas");
    },
  });

  function alterar<K extends keyof DadosFormulario>(
    campo: K,
    valor: DadosFormulario[K],
  ) {
    setDados((atuais) => ({ ...atuais, [campo]: valor }));
  }

  const erro = salvar.error instanceof ApiError ? salvar.error : null;
  const erroCurso = erro?.campos.curso_id;
  const erroNome = erro?.campos.nome;
  const erroDia = erro?.campos.dia_semana;

  const listaCursos = cursos.data?.cursos ?? [];
  const dias = opcoes.data?.dias_semana ?? [];
  const semCursos = !cursos.isPending && listaCursos.length === 0;
  const semDias = !opcoes.isPending && dias.length === 0;
  const podeSalvar =
    !semCursos &&
    !semDias &&
    !cursos.isPending &&
    !opcoes.isPending &&
    !salvar.isPending;

  const titulo = editando ? "Editar turma" : "Nova turma";

  if (editando && turma.isPending) {
    return (
      <>
        <PageHeader trilha="Turmas" title={titulo} />
        <Card>
          <p className={styles.carregando} role="status">
            Carregando turma…
          </p>
        </Card>
      </>
    );
  }

  if (editando && turma.isError) {
    return (
      <>
        <PageHeader trilha="Turmas" title={titulo} />
        <Card>
          <Alert variant="danger" title="Turma não encontrada">
            {turma.error instanceof ApiError
              ? turma.error.message
              : "Não foi possível carregar a turma."}
          </Alert>
          <div className={styles.acoesFormulario}>
            <Button variant="secondary" onClick={() => navegar("/turmas")}>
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
        trilha="Turmas"
        title={titulo}
        description={
          editando
            ? "Atualize o curso, o horário e a situação da turma."
            : "Escolha o curso e defina o horário da nova turma."
        }
        actions={
          <Button
            variant="secondary"
            iconLeft={<Icon name="arrow-left" />}
            onClick={() => navegar("/turmas")}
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

          {semCursos ? (
            <Alert variant="warning" title="Nenhum curso cadastrado">
              Toda turma pertence a um curso.{" "}
              <a href="/cursos/novo">Cadastre um curso</a> na interface antiga
              antes de criar turmas.
            </Alert>
          ) : null}

          {cursos.isError ? (
            <Alert variant="danger" title="Cursos indisponíveis">
              Não foi possível carregar os cursos. Tente novamente em instantes.
            </Alert>
          ) : null}

          {opcoes.isError ? (
            <Alert variant="danger" title="Dias da semana indisponíveis">
              Não foi possível carregar os dias da semana. Tente novamente em
              instantes.
            </Alert>
          ) : null}

          <div className={styles.grade2}>
            <Field
              label="Curso"
              htmlFor="turma-curso"
              required
              error={erroCurso}
              hint={
                editando
                  ? "Trocar o curso move as chamadas antigas para a matéria Neutra do curso novo."
                  : undefined
              }
            >
              <Select
                id="turma-curso"
                value={dados.curso_id}
                required
                autoFocus
                disabled={semCursos}
                invalid={Boolean(erroCurso)}
                aria-describedby={
                  [erroCurso ? "turma-curso-erro" : "", editando ? "turma-curso-dica" : ""]
                    .filter(Boolean)
                    .join(" ") || undefined
                }
                onChange={(evento) => alterar("curso_id", evento.target.value)}
              >
                <option value="">Selecione um curso</option>
                {listaCursos.map((curso) => (
                  <option key={curso.id} value={curso.id}>
                    {curso.nome}
                  </option>
                ))}
              </Select>
            </Field>

            <Field
              label="Nome da turma"
              htmlFor="turma-nome"
              required
              error={erroNome}
            >
              <Input
                id="turma-nome"
                value={dados.nome}
                maxLength={120}
                required
                invalid={Boolean(erroNome)}
                aria-describedby={erroNome ? "turma-nome-erro" : undefined}
                onChange={(evento) => alterar("nome", evento.target.value)}
              />
            </Field>
          </div>

          <div className={styles.grade3}>
            <Field
              label="Dia da semana"
              htmlFor="turma-dia"
              required
              error={erroDia}
            >
              <Select
                id="turma-dia"
                value={dados.dia_semana}
                required
                disabled={semDias}
                invalid={Boolean(erroDia)}
                aria-describedby={erroDia ? "turma-dia-erro" : undefined}
                onChange={(evento) =>
                  alterar("dia_semana", evento.target.value)
                }
              >
                <option value="">Selecione o dia</option>
                {dias.map((dia) => (
                  <option key={dia} value={dia}>
                    {nomeDia(dia)}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Horário inicial" htmlFor="turma-inicio">
              <Input
                id="turma-inicio"
                type="time"
                value={dados.horario_inicio}
                onChange={(evento) =>
                  alterar("horario_inicio", evento.target.value)
                }
              />
            </Field>

            <Field label="Horário final" htmlFor="turma-fim">
              <Input
                id="turma-fim"
                type="time"
                value={dados.horario_fim}
                onChange={(evento) =>
                  alterar("horario_fim", evento.target.value)
                }
              />
            </Field>
          </div>

          <div className={styles.marcacao}>
            <Checkbox
              id="turma-ativa"
              label="Turma ativa"
              hint="Turmas inativas continuam visíveis, mas não aparecem nas opções de matrícula."
              checked={dados.ativa}
              onChange={(evento) => alterar("ativa", evento.target.checked)}
            />
          </div>

          <div className={styles.acoesFormulario}>
            <Button
              type="submit"
              iconLeft={<Icon name="check" />}
              loading={salvar.isPending}
              disabled={!podeSalvar}
            >
              Salvar
            </Button>
            <Button
              variant="secondary"
              onClick={() => navegar("/turmas")}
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
