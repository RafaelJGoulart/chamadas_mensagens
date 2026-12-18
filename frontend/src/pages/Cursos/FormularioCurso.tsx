import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert } from "../../components/base/Alert";
import { Button } from "../../components/base/Button";
import { Icon } from "../../components/base/Icon";
import { IconButton } from "../../components/base/IconButton";
import { Field } from "../../components/form/Field";
import { Input } from "../../components/form/Input";
import { Textarea } from "../../components/form/Textarea";
import { Card } from "../../components/layout/Card";
import { PageHeader } from "../../components/layout/PageHeader";
import { useToast } from "../../hooks/useToast";
import { api, ApiError } from "../../services/api";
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

interface MateriaApi {
  id: number;
  nome: string;
  chamadas: number;
}

interface MateriaLinha {
  chave: string;
  id?: number;
  nome: string;
  chamadas: number;
}

interface MateriaEnvio {
  id?: number;
  nome: string;
}

const VAZIO: DadosFormulario = { nome: "", descricao: "" };

export function FormularioCursoPage() {
  const { id } = useParams();
  const editando = Boolean(id);
  const navegar = useNavigate();
  const { mostrar } = useToast();
  const cliente = useQueryClient();
  const [dados, setDados] = useState<DadosFormulario>(VAZIO);
  const [materias, setMaterias] = useState<MateriaLinha[]>([]);
  const [erroLocal, setErroLocal] = useState("");
  const proximaChave = useRef(0);

  const curso = useQuery({
    queryKey: ["curso", id],
    queryFn: () =>
      api<{ curso: Curso }>(`/api/cursos/${id}`).then(
        (resposta) => resposta.curso,
      ),
    enabled: editando,
    retry: 0,
    refetchOnWindowFocus: false,
  });

  const materiasConsulta = useQuery({
    queryKey: ["materias", id],
    queryFn: () =>
      api<{ materias: MateriaApi[] }>(`/api/materias?curso_id=${id}`).then(
        (resposta) => resposta.materias,
      ),
    enabled: editando,
    retry: 0,
    refetchOnWindowFocus: false,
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

  useEffect(() => {
    if (!materiasConsulta.data) {
      return;
    }
    setMaterias(
      materiasConsulta.data.map((materia) => ({
        chave: `materia-${materia.id}`,
        id: materia.id,
        nome: materia.nome,
        chamadas: materia.chamadas,
      })),
    );
  }, [materiasConsulta.data]);

  const salvar = useMutation({
    mutationFn: (formulario: DadosFormulario & { materias: MateriaEnvio[] }) =>
      api<RespostaCurso>(editando ? `/api/cursos/${id}` : "/api/cursos", {
        method: editando ? "PATCH" : "POST",
        body: editando
          ? {
              nome: formulario.nome,
              descricao: formulario.descricao,
              materias: formulario.materias,
            }
          : {
              nome: formulario.nome,
              descricao: formulario.descricao,
            },
      }),
    onSuccess: (resposta) => {
      cliente.invalidateQueries({ queryKey: ["cursos"] });
      cliente.invalidateQueries({ queryKey: ["materias"] });
      cliente.invalidateQueries({ queryKey: ["chamadas"] });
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

  function adicionarMateria() {
    setErroLocal("");
    setMaterias((atuais) => [
      ...atuais,
      {
        chave: `nova-${proximaChave.current++}`,
        nome: "",
        chamadas: 0,
      },
    ]);
  }

  function alterarMateria(chave: string, nome: string) {
    setMaterias((atuais) =>
      atuais.map((materia) =>
        materia.chave === chave ? { ...materia, nome } : materia,
      ),
    );
  }

  function removerMateria(chave: string) {
    setErroLocal("");
    setMaterias((atuais) =>
      atuais.filter((materia) => materia.chave !== chave),
    );
  }

  function enviar(evento: React.FormEvent) {
    evento.preventDefault();
    setErroLocal("");

    if (editando) {
      if (materias.length === 0) {
        setErroLocal("Mantenha ao menos uma matéria no curso.");
        return;
      }
      const nomes = materias.map((materia) => materia.nome.trim());
      if (nomes.some((nome) => !nome)) {
        setErroLocal("Informe o nome de todas as matérias.");
        return;
      }
      const vistos = new Set<string>();
      for (const nome of nomes) {
        const chave = nome.toLowerCase();
        if (vistos.has(chave)) {
          setErroLocal(`Há mais de uma matéria chamada "${nome}".`);
          return;
        }
        vistos.add(chave);
      }
    }

    salvar.mutate({
      nome: dados.nome,
      descricao: dados.descricao,
      materias: editando
        ? materias.map((materia) => ({
            id: materia.id,
            nome: materia.nome.trim(),
          }))
        : [],
    });
  }

  const erro = salvar.error instanceof ApiError ? salvar.error : null;
  const erroNome = erro?.campos.nome;

  const titulo = editando ? "Editar curso" : "Novo curso";

  if (editando && (curso.isPending || materiasConsulta.isPending)) {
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
            ? "Atualize o nome, a descrição e as matérias do curso."
            : "Depois de salvar, cadastre as matérias e as turmas deste curso."
        }
        actions={
          <Button
            variant="secondary"
            iconLeft={<Icon name="arrow-left" />}
            onClick={() => navegar("/cursos")}
          >
            Voltar
          </Button>
        }
      />

      <Card>
        <form className={styles.formulario} onSubmit={enviar}>
          {erro ? (
            <Alert variant="danger" title="Não foi possível salvar">
              {erro.message}
            </Alert>
          ) : null}

          {erroLocal ? (
            <Alert variant="danger" title="Revise os dados">
              {erroLocal}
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

          {editando ? (
            <section
              className={styles.secao}
              aria-labelledby="curso-materias-titulo"
            >
              <div className={styles.secaoTopo}>
                <div>
                  <h2
                    id="curso-materias-titulo"
                    className={styles.secaoTitulo}
                  >
                    Matérias
                  </h2>
                  <p className={styles.secaoDescricao}>
                    Edite, adicione ou remova as matérias usadas nas chamadas
                    deste curso. Matérias com chamadas lançadas não podem ser
                    removidas.
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  iconLeft={<Icon name="plus-circle" />}
                  disabled={salvar.isPending}
                  onClick={adicionarMateria}
                >
                  Adicionar matéria
                </Button>
              </div>

              {materiasConsulta.isError ? (
                <Alert
                  variant="danger"
                  title="Não foi possível carregar as matérias"
                >
                  {materiasConsulta.error instanceof ApiError
                    ? materiasConsulta.error.message
                    : "Tente recarregar a página."}
                </Alert>
              ) : null}

              {materias.length === 0 ? (
                <p className={styles.semMaterias}>
                  Nenhuma matéria cadastrada. Adicione ao menos uma para salvar
                  o curso.
                </p>
              ) : (
                <ul className={styles.listaMaterias}>
                  {materias.map((materia, indice) => {
                    const bloqueada = Boolean(
                      materia.id && materia.chamadas > 0,
                    );
                    const rotuloRemover = bloqueada
                      ? `Não é possível remover ${materia.nome}: há chamadas lançadas`
                      : `Remover matéria ${materia.nome || indice + 1}`;
                    return (
                      <li key={materia.chave} className={styles.linhaMateria}>
                        <Input
                          className={styles.entradaMateria}
                          value={materia.nome}
                          maxLength={120}
                          placeholder="Nome da matéria"
                          aria-label={`Nome da matéria ${indice + 1}`}
                          autoFocus={!materia.id}
                          disabled={salvar.isPending}
                          onChange={(evento) =>
                            alterarMateria(materia.chave, evento.target.value)
                          }
                        />
                        {materia.id ? (
                          <span className={styles.contagemMateria}>
                            {materia.chamadas}{" "}
                            {materia.chamadas === 1
                              ? "chamada"
                              : "chamadas"}
                          </span>
                        ) : (
                          <span className={styles.novaMateria}>Nova</span>
                        )}
                        <IconButton
                          label={rotuloRemover}
                          icon={<Icon name="trash-2" size={16} />}
                          variant="danger"
                          size="sm"
                          disabled={bloqueada || salvar.isPending}
                          onClick={() => removerMateria(materia.chave)}
                        />
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          ) : (
            <p className={styles.dica}>
              Todo curso nasce com a matéria <strong>Neutra</strong>, usada
              para agrupar chamadas antigas. Depois de salvar, as demais
              matérias podem ser cadastradas na edição do curso.
            </p>
          )}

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
