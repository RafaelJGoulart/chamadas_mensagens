import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Alert } from "../../components/base/Alert";
import { Button } from "../../components/base/Button";
import { Icon } from "../../components/base/Icon";
import { Field } from "../../components/form/Field";
import { Select } from "../../components/form/Select";
import { Card } from "../../components/layout/Card";
import { PageHeader } from "../../components/layout/PageHeader";
import { api } from "../../services/api";
import type { MateriaResumo, TurmaOpcao } from "../../types/models";
import styles from "./Chamadas.module.css";

export function FormularioChamadaPage() {
  const navegar = useNavigate();
  const [parametros] = useSearchParams();
  const [turmaId, setTurmaId] = useState(parametros.get("turma") ?? "");
  const [materiaId, setMateriaId] = useState(
    parametros.get("materia") ?? "",
  );
  const [erroLocal, setErroLocal] = useState("");
  const turmaAnterior = useRef(turmaId);

  useEffect(() => {
    const turmaUrl = parametros.get("turma");
    if (!turmaUrl) {
      return;
    }
    const proximos = new URLSearchParams();
    const materiaUrl = parametros.get("materia");
    if (materiaUrl) {
      proximos.set("materia", materiaUrl);
    }
    proximos.set("nova", "1");
    navegar(
      `/chamadas/turma/${turmaUrl}?${proximos.toString()}`,
      { replace: true },
    );
  }, [navegar, parametros]);

  const turmas = useQuery({
    queryKey: ["turmas", "ativas"],
    queryFn: () =>
      api<{ turmas: TurmaOpcao[] }>("/api/turmas?ativa=1").then(
        (resposta) => resposta.turmas,
      ),
  });

  const turmaSelecionada = useMemo(
    () => turmas.data?.find((turma) => String(turma.id) === turmaId),
    [turmas.data, turmaId],
  );

  const materias = useQuery({
    queryKey: ["materias", turmaSelecionada?.curso?.id ?? null],
    enabled: Boolean(turmaSelecionada?.curso?.id),
    queryFn: () =>
      api<{ materias: MateriaResumo[] }>(
        `/api/materias?curso_id=${turmaSelecionada?.curso?.id}`,
      ).then((resposta) => resposta.materias),
  });

  useEffect(() => {
    if (turmaAnterior.current !== turmaId) {
      turmaAnterior.current = turmaId;
      setMateriaId("");
    }
  }, [turmaId]);

  function enviar(evento: React.FormEvent) {
    evento.preventDefault();
    setErroLocal("");
    if (!turmaId) {
      setErroLocal("Selecione uma turma.");
      return;
    }
    if (!materiaId) {
      setErroLocal("Selecione uma matéria.");
      return;
    }
    const proximos = new URLSearchParams();
    proximos.set("materia", materiaId);
    proximos.set("nova", "1");
    navegar(`/chamadas/turma/${turmaId}?${proximos.toString()}`);
  }

  return (
    <>
      <PageHeader
        trilha="Chamadas"
        title="Nova chamada"
        description="Escolha a turma e a matéria. A aula será lançada na própria matriz, em uma coluna destacada no final da tabela."
      />

      <Card>
        <form className={styles.formulario} onSubmit={enviar} noValidate>
          {erroLocal ? (
            <Alert variant="danger" title="Dados incompletos">
              {erroLocal}
            </Alert>
          ) : null}

          <Field label="Turma" htmlFor="chamada-turma" required>
            <Select
              id="chamada-turma"
              value={turmaId}
              disabled={turmas.isPending}
              onChange={(evento) => setTurmaId(evento.target.value)}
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
              value={materiaId}
              disabled={!turmaSelecionada || materias.isPending}
              onChange={(evento) => setMateriaId(evento.target.value)}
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

          <div className={styles.acoesFormulario}>
            <Button type="submit" iconLeft={<Icon name="calendar" />}>
              Abrir matriz e lançar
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
