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
import { useToast } from "../../hooks/useToast";
import { api, ApiError } from "../../services/api";
import type { Aluno, TurmaOpcao } from "../../types/models";
import styles from "./Alunos.module.css";

interface RespostaAluno {
  aluno: Aluno;
  mensagem?: string;
}

interface DadosFormulario {
  nome: string;
  telefone: string;
  celular: string;
  comercial: string;
  responsavel: string;
  turma_id: string;
  flag_coordenacao: boolean;
}

const VAZIO: DadosFormulario = {
  nome: "",
  telefone: "",
  celular: "",
  comercial: "",
  responsavel: "",
  turma_id: "",
  flag_coordenacao: false,
};

export function FormularioAlunoPage() {
  const { id } = useParams();
  const editando = Boolean(id);
  const navegar = useNavigate();
  const { mostrar } = useToast();
  const cliente = useQueryClient();
  const [dados, setDados] = useState<DadosFormulario>(VAZIO);

  const aluno = useQuery({
    queryKey: ["aluno", id],
    queryFn: () =>
      api<{ aluno: Aluno }>(`/api/alunos/${id}`).then((resposta) => resposta.aluno),
    enabled: editando,
    retry: 0,
  });

  const turmas = useQuery({
    queryKey: ["turmas", "ativas"],
    queryFn: () =>
      api<{ turmas: TurmaOpcao[] }>("/api/turmas?ativa=1").then(
        (resposta) => resposta.turmas,
      ),
    enabled: !editando,
  });

  useEffect(() => {
    if (!aluno.data) {
      return;
    }
    setDados({
      nome: aluno.data.nome,
      telefone: aluno.data.telefone ?? "",
      celular: aluno.data.celular ?? "",
      comercial: aluno.data.comercial ?? "",
      responsavel: aluno.data.responsavel ?? "",
      turma_id: "",
      flag_coordenacao: aluno.data.flag_coordenacao,
    });
  }, [aluno.data]);

  const salvar = useMutation({
    mutationFn: (formulario: DadosFormulario) =>
      api<RespostaAluno>(
        editando ? `/api/alunos/${id}` : "/api/alunos",
        {
          method: editando ? "PATCH" : "POST",
          body: {
            nome: formulario.nome,
            telefone: formulario.telefone,
            celular: formulario.celular,
            comercial: formulario.comercial,
            responsavel: formulario.responsavel,
            flag_coordenacao: formulario.flag_coordenacao,
            ...(editando
              ? {}
              : {
                  turma_id: formulario.turma_id
                    ? Number(formulario.turma_id)
                    : null,
                }),
          },
        },
      ),
    onSuccess: (resposta) => {
      cliente.invalidateQueries({ queryKey: ["alunos"] });
      if (id) {
        cliente.invalidateQueries({ queryKey: ["aluno", id] });
      }
      mostrar({
        mensagem: resposta.mensagem ?? "Aluno salvo.",
        variant: "success",
      });
      navegar("/alunos");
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

  const titulo = editando ? "Editar aluno" : "Novo aluno";

  if (editando && aluno.isPending) {
    return (
      <>
        <PageHeader trilha="Alunos" title={titulo} />
        <Card>
          <p className={styles.carregando} role="status">
            Carregando aluno…
          </p>
        </Card>
      </>
    );
  }

  if (editando && aluno.isError) {
    return (
      <>
        <PageHeader trilha="Alunos" title={titulo} />
        <Card>
          <Alert variant="danger" title="Aluno não encontrado">
            {aluno.error instanceof ApiError
              ? aluno.error.message
              : "Não foi possível carregar o cadastro."}
          </Alert>
          <div className={styles.acoesFormulario}>
            <Button variant="secondary" onClick={() => navegar("/alunos")}>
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
        trilha="Alunos"
        title={titulo}
        description={
          editando
            ? "Atualize os contatos e o acompanhamento do aluno."
            : "Preencha os dados e, se quiser, já matricule o aluno em uma turma."
        }
        actions={
          <Button
            variant="secondary"
            iconLeft={<Icon name="arrow-left" />}
            onClick={() => navegar("/alunos")}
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

          <Field label="Nome completo" htmlFor="aluno-nome" required error={erroNome}>
            <Input
              id="aluno-nome"
              value={dados.nome}
              maxLength={160}
              required
              autoFocus
              invalid={Boolean(erroNome)}
              aria-describedby={erroNome ? "aluno-nome-erro" : undefined}
              autoComplete="name"
              onChange={(evento) => alterar("nome", evento.target.value)}
            />
          </Field>

          <div className={styles.grade}>
            <Field label="Telefone" htmlFor="aluno-telefone">
              <Input
                id="aluno-telefone"
                value={dados.telefone}
                maxLength={30}
                inputMode="tel"
                onChange={(evento) => alterar("telefone", evento.target.value)}
              />
            </Field>

            <Field label="Celular" htmlFor="aluno-celular">
              <Input
                id="aluno-celular"
                value={dados.celular}
                maxLength={30}
                inputMode="tel"
                onChange={(evento) => alterar("celular", evento.target.value)}
              />
            </Field>

            <Field label="Comercial" htmlFor="aluno-comercial">
              <Input
                id="aluno-comercial"
                value={dados.comercial}
                maxLength={30}
                inputMode="tel"
                onChange={(evento) => alterar("comercial", evento.target.value)}
              />
            </Field>
          </div>

          <Field label="Responsável" htmlFor="aluno-responsavel">
            <Input
              id="aluno-responsavel"
              value={dados.responsavel}
              maxLength={160}
              autoComplete="name"
              onChange={(evento) => alterar("responsavel", evento.target.value)}
            />
          </Field>

          {!editando ? (
            <Field
              label="Matricular nesta turma"
              htmlFor="aluno-turma"
              hint="Se a turma já tiver chamadas lançadas, o aluno entra com ausência em todas elas."
            >
              <Select
                id="aluno-turma"
                value={dados.turma_id}
                onChange={(evento) => alterar("turma_id", evento.target.value)}
              >
                <option value="">— Não matricular agora —</option>
                {(turmas.data ?? []).map((turma) => (
                  <option key={turma.id} value={turma.id}>
                    {turma.nome}
                    {turma.curso ? ` (${turma.curso.nome})` : ""}
                  </option>
                ))}
              </Select>
            </Field>
          ) : null}

          {!editando && turmas.isError ? (
            <Alert variant="warning" title="Turmas indisponíveis">
              Não foi possível carregar as turmas. O aluno pode ser salvo e
              matriculado depois.
            </Alert>
          ) : null}

          <div className={styles.marcacao}>
            <Checkbox
              id="aluno-coordenacao"
              label="Acompanhamento pela coordenação"
              hint="O aluno continua nas chamadas e nos cálculos de frequência."
              checked={dados.flag_coordenacao}
              onChange={(evento) =>
                alterar("flag_coordenacao", evento.target.checked)
              }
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
              onClick={() => navegar("/alunos")}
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
