import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert } from "../../components/base/Alert";
import { Button } from "../../components/base/Button";
import { Icon } from "../../components/base/Icon";
import { Field } from "../../components/form/Field";
import { Input } from "../../components/form/Input";
import { Select } from "../../components/form/Select";
import { Card } from "../../components/layout/Card";
import { PageHeader } from "../../components/layout/PageHeader";
import { useToast } from "../../hooks/useToast";
import { api, ApiError } from "../../lib/api";
import type { MateriaResumo, TurmaOpcao } from "../../types/models";
import styles from "./Chamadas.module.css";

interface ChamadaForm {
  turma_id: string;
  materia_id: string;
  data: string;
  conteudo: string;
  observacao: string;
}

function hojeLocal() {
  const agora = new Date();
  const mes = String(agora.getMonth() + 1).padStart(2, "0");
  const dia = String(agora.getDate()).padStart(2, "0");
  return `${agora.getFullYear()}-${mes}-${dia}`;
}

export function FormularioChamadaPage() {
  const navegar = useNavigate();
  const [parametros] = useSearchParams();
  const { mostrar } = useToast();
  const cliente = useQueryClient();
  const [dados, setDados] = useState<ChamadaForm>(() => ({
    turma_id: parametros.get("turma") ?? "",
    materia_id: parametros.get("materia") ?? "",
    data: hojeLocal(),
    conteudo: "",
    observacao: "",
  }));
  const [erroLocal, setErroLocal] = useState("");
  const turmaAnterior = useRef(dados.turma_id);

  const turmas = useQuery({
    queryKey: ["turmas", "ativas"],
    queryFn: () =>
      api<{ turmas: TurmaOpcao[] }>("/api/turmas?ativa=1").then(
        (resposta) => resposta.turmas,
      ),
  });

  const turmaSelecionada = useMemo(
    () => turmas.data?.find((turma) => String(turma.id) === dados.turma_id),
    [turmas.data, dados.turma_id],
  );

  const materias = useQuery({
    queryKey: ["materias", turmaSelecionada?.curso?.id ?? null],
    enabled: Boolean(turmaSelecionada?.curso?.id),
    queryFn: () =>
      api<{ materias: MateriaResumo[] }>(
        `/api/materias?curso_id=${turmaSelecionada?.curso?.id}`,
      ).then((resposta) => resposta.materias),
  });

  // Trocar de turma invalida a matéria (pertence a outro curso), mas a
  // primeira renderização preserva a matéria vinda da URL.
  useEffect(() => {
    if (turmaAnterior.current !== dados.turma_id) {
      turmaAnterior.current = dados.turma_id;
      setDados((atuais) =>
        atuais.materia_id ? { ...atuais, materia_id: "" } : atuais,
      );
    }
  }, [dados.turma_id]);

  const salvar = useMutation({
    mutationFn: () =>
      api<{ mensagem: string }>("/api/chamadas", {
        method: "POST",
        body: {
          turma_id: Number(dados.turma_id),
          materia_id: Number(dados.materia_id),
          data: dados.data,
          conteudo: dados.conteudo,
          observacao: dados.observacao,
        },
      }),
    onSuccess: (resposta) => {
      cliente.invalidateQueries({ queryKey: ["chamadas"] });
      mostrar({ mensagem: resposta.mensagem, variant: "success" });
      navegar(
        `/chamadas/turma/${dados.turma_id}?materia=${dados.materia_id}`,
      );
    },
  });

  function alterar<K extends keyof ChamadaForm>(campo: K, valor: ChamadaForm[K]) {
    setDados((atuais) => ({ ...atuais, [campo]: valor }));
  }

  function enviar(evento: React.FormEvent) {
    evento.preventDefault();
    setErroLocal("");
    if (!dados.turma_id) {
      setErroLocal("Selecione uma turma.");
      return;
    }
    if (!dados.materia_id) {
      setErroLocal("Selecione uma matéria.");
      return;
    }
    if (!dados.data) {
      setErroLocal("Informe a data da chamada.");
      return;
    }
    salvar.mutate();
  }

  const erroApi = salvar.error instanceof ApiError ? salvar.error : null;

  return (
    <>
      <PageHeader
        trilha="Chamadas"
        title="Nova chamada"
        description="A chamada gera presença como ausente para os alunos matriculados; ajuste os estados depois na matriz."
      />

      <Card>
        <form className={styles.formulario} onSubmit={enviar} noValidate>
          {erroLocal ? (
            <Alert variant="danger" title="Dados incompletos">
              {erroLocal}
            </Alert>
          ) : null}

          {erroApi ? (
            <Alert variant="danger" title="Não foi possível salvar">
              {erroApi.message}
            </Alert>
          ) : null}

          <Field label="Turma" htmlFor="chamada-turma" required>
            <Select
              id="chamada-turma"
              value={dados.turma_id}
              disabled={salvar.isPending || turmas.isPending}
              onChange={(evento) => alterar("turma_id", evento.target.value)}
            >
              <option value="">
                {turmas.isPending ? "Carregando…" : "Selecione uma turma"}
              </option>
              {turmas.data?.map((turma) => (
                <option key={turma.id} value={turma.id}>
                  {turma.nome}
                  {turma.curso ? ` — ${turma.curso.nome}` : ""}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Matéria" htmlFor="chamada-materia" required>
            <Select
              id="chamada-materia"
              value={dados.materia_id}
              disabled={
                salvar.isPending || !turmaSelecionada || materias.isPending
              }
              onChange={(evento) => alterar("materia_id", evento.target.value)}
            >
              <option value="">
                {!turmaSelecionada
                  ? "Escolha a turma primeiro"
                  : materias.isPending
                    ? "Carregando…"
                    : "Selecione uma matéria"}
              </option>
              {materias.data?.map((materia) => (
                <option key={materia.id} value={materia.id}>
                  {materia.nome}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Data" htmlFor="chamada-data" required>
            <Input
              id="chamada-data"
              type="date"
              value={dados.data}
              max={hojeLocal()}
              disabled={salvar.isPending}
              onChange={(evento) => alterar("data", evento.target.value)}
            />
          </Field>

          <Field label="Conteúdo" htmlFor="chamada-conteudo">
            <Input
              id="chamada-conteudo"
              value={dados.conteudo}
              disabled={salvar.isPending}
              onChange={(evento) => alterar("conteudo", evento.target.value)}
            />
          </Field>

          <Field label="Observação" htmlFor="chamada-observacao">
            <Input
              id="chamada-observacao"
              value={dados.observacao}
              disabled={salvar.isPending}
              onChange={(evento) => alterar("observacao", evento.target.value)}
            />
          </Field>

          <div className={styles.acoesFormulario}>
            <Button
              type="submit"
              iconLeft={<Icon name="check" />}
              loading={salvar.isPending}
            >
              Salvar chamada
            </Button>
            <Button
              variant="secondary"
              type="button"
              onClick={() => navegar("/chamadas")}
            >
              Cancelar
            </Button>
          </div>
        </form>
      </Card>
    </>
  );
}
