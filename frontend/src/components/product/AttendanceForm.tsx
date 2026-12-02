import { useId, useState } from "react";
import type { AlunoResumo, MateriaResumo } from "../../types/models";
import { Alert } from "../base/Alert";
import { Button } from "../base/Button";
import { Icon } from "../base/Icon";
import { Checkbox } from "../form/Checkbox";
import { Field } from "../form/Field";
import { Input } from "../form/Input";
import { Select } from "../form/Select";
import { Textarea } from "../form/Textarea";
import styles from "./AttendanceForm.module.css";

export interface AttendancePayload {
  data: string;
  materia_id: number;
  conteudo: string;
  observacao: string;
  presentes: number[];
}

export interface AttendanceFormProps {
  materias: MateriaResumo[];
  alunos: AlunoResumo[];
  iniciais?: Partial<AttendancePayload>;
  onSubmit: (payload: AttendancePayload) => void;
  onCancelar?: () => void;
  enviando?: boolean;
  erro?: string;
}

function hoje(): string {
  const agora = new Date();
  const mes = String(agora.getMonth() + 1).padStart(2, "0");
  const dia = String(agora.getDate()).padStart(2, "0");
  return `${agora.getFullYear()}-${mes}-${dia}`;
}

/**
 * Formulário único de lançamento de chamada, usado na página e no modal.
 * Só permite presente/falta; a reposição é lançada depois, na matriz.
 */
export function AttendanceForm({
  materias,
  alunos,
  iniciais,
  onSubmit,
  onCancelar,
  enviando = false,
  erro,
}: AttendanceFormProps) {
  const id = useId();
  const [data, setData] = useState(iniciais?.data ?? hoje());
  const [materiaId, setMateriaId] = useState(
    iniciais?.materia_id ?? materias[0]?.id ?? 0,
  );
  const [conteudo, setConteudo] = useState(iniciais?.conteudo ?? "");
  const [observacao, setObservacao] = useState(iniciais?.observacao ?? "");
  const [presentes, setPresentes] = useState<Set<number>>(
    () => new Set(iniciais?.presentes ?? []),
  );

  function alternar(alunoId: number, marcado: boolean) {
    setPresentes((atuais) => {
      const proximo = new Set(atuais);
      if (marcado) {
        proximo.add(alunoId);
      } else {
        proximo.delete(alunoId);
      }
      return proximo;
    });
  }

  function marcarTodos(marcado: boolean) {
    setPresentes(marcado ? new Set(alunos.map((aluno) => aluno.id)) : new Set());
  }

  return (
    <form
      className={styles.formulario}
      onSubmit={(evento) => {
        evento.preventDefault();
        onSubmit({
          data,
          materia_id: Number(materiaId),
          conteudo: conteudo.trim(),
          observacao: observacao.trim(),
          presentes: [...presentes],
        });
      }}
    >
      {erro ? (
        <Alert variant="danger" title="Não foi possível lançar">
          {erro}
        </Alert>
      ) : null}

      <div className={styles.grade}>
        <Field label="Data da aula" htmlFor={`${id}-data`} required>
          <Input
            id={`${id}-data`}
            type="date"
            value={data}
            max={hoje()}
            required
            onChange={(evento) => setData(evento.target.value)}
          />
        </Field>

        <Field label="Matéria" htmlFor={`${id}-materia`} required>
          <Select
            id={`${id}-materia`}
            value={materiaId}
            required
            disabled={materias.length === 0}
            onChange={(evento) => setMateriaId(Number(evento.target.value))}
          >
            {materias.length === 0 ? (
              <option value="">Nenhuma matéria cadastrada</option>
            ) : null}
            {materias.map((materia) => (
              <option key={materia.id} value={materia.id}>
                {materia.nome}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <Field label="Conteúdo da aula" htmlFor={`${id}-conteudo`} hint="Opcional">
        <Input
          id={`${id}-conteudo`}
          value={conteudo}
          maxLength={500}
          placeholder="Assunto trabalhado"
          onChange={(evento) => setConteudo(evento.target.value)}
        />
      </Field>

      <Field label="Observação" htmlFor={`${id}-observacao`} hint="Opcional">
        <Textarea
          id={`${id}-observacao`}
          value={observacao}
          maxLength={500}
          className={styles.observacao}
          onChange={(evento) => setObservacao(evento.target.value)}
        />
      </Field>

      <div className={styles.listaCabecalho}>
        <div>
          <p className={styles.listaTitulo}>Quem veio</p>
          <p className={styles.listaContagem} role="status">
            {presentes.size} de {alunos.length} presentes
          </p>
        </div>
        <div className={styles.atalhos}>
          <Button size="sm" variant="secondary" onClick={() => marcarTodos(true)}>
            Todos presentes
          </Button>
          <Button size="sm" variant="secondary" onClick={() => marcarTodos(false)}>
            Todos ausentes
          </Button>
        </div>
      </div>

      <ul className={styles.lista}>
        {alunos.map((aluno) => (
          <li key={aluno.id} className={styles.aluno}>
            <Checkbox
              id={`${id}-aluno-${aluno.id}`}
              label={aluno.nome}
              checked={presentes.has(aluno.id)}
              onChange={(evento) => alternar(aluno.id, evento.target.checked)}
            />
            {aluno.flag_coordenacao ? (
              <span className={styles.marca}>
                <Icon name="flag" size={12} /> Coordenação
              </span>
            ) : null}
          </li>
        ))}
        {alunos.length === 0 ? (
          <li className={styles.semAlunos}>Nenhum aluno ativo matriculado.</li>
        ) : null}
      </ul>

      <div className={styles.acoes}>
        <Button
          type="submit"
          iconLeft={<Icon name="check" />}
          loading={enviando}
          disabled={alunos.length === 0 || materias.length === 0}
        >
          Lançar chamada
        </Button>
        {onCancelar ? (
          <Button variant="secondary" onClick={onCancelar} disabled={enviando}>
            Cancelar
          </Button>
        ) : null}
      </div>
    </form>
  );
}
