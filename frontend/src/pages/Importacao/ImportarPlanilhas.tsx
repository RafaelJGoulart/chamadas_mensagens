import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Alert } from "../../components/base/Alert";
import { Button } from "../../components/base/Button";
import { Icon } from "../../components/base/Icon";
import { Field } from "../../components/form/Field";
import { Card } from "../../components/layout/Card";
import { PageHeader } from "../../components/layout/PageHeader";
import { useToast } from "../../hooks/useToast";
import { api, ApiError } from "../../services/api";
import styles from "./Importacao.module.css";

interface ResultadoImportacao {
  turmas: number;
  alunos: number;
  alunos_ativos: number;
  matriculas: number;
  chamadas: number;
  presencas: number;
  backup: string | null;
}

const RESUMO: { chave: keyof ResultadoImportacao; rotulo: string }[] = [
  { chave: "turmas", rotulo: "Turmas" },
  { chave: "alunos", rotulo: "Alunos" },
  { chave: "alunos_ativos", rotulo: "Alunos ativos" },
  { chave: "matriculas", rotulo: "Matrículas" },
  { chave: "chamadas", rotulo: "Chamadas" },
  { chave: "presencas", rotulo: "Presenças" },
];

export function ImportarPlanilhasPage() {
  const { mostrar } = useToast();
  const cliente = useQueryClient();
  const cadastro = useRef<HTMLInputElement>(null);
  const chamadas = useRef<HTMLInputElement>(null);
  const [erroLocal, setErroLocal] = useState("");
  const [resultado, setResultado] = useState<ResultadoImportacao | null>(null);

  const importar = useMutation({
    mutationFn: (formData: FormData) =>
      api<{ resultado: ResultadoImportacao; mensagem: string }>(
        "/api/importacao",
        { method: "POST", formData },
      ),
    onSuccess: (resposta) => {
      setResultado(resposta.resultado);
      cliente.invalidateQueries();
      mostrar({ mensagem: resposta.mensagem, variant: "success" });
    },
  });

  function enviar(evento: React.FormEvent) {
    evento.preventDefault();
    setErroLocal("");
    setResultado(null);

    const arquivoCadastro = cadastro.current?.files?.[0];
    const arquivoChamadas = chamadas.current?.files?.[0];
    if (!arquivoCadastro || !arquivoChamadas) {
      setErroLocal("Selecione os dois arquivos .xlsx para importar.");
      return;
    }
    if (
      !arquivoCadastro.name.toLowerCase().endsWith(".xlsx") ||
      !arquivoChamadas.name.toLowerCase().endsWith(".xlsx")
    ) {
      setErroLocal("Os arquivos precisam estar no formato .xlsx.");
      return;
    }

    const formData = new FormData();
    formData.append("cadastro", arquivoCadastro);
    formData.append("chamadas", arquivoChamadas);
    importar.mutate(formData);
  }

  const erroApi = importar.error instanceof ApiError ? importar.error : null;

  return (
    <>
      <PageHeader
        trilha="Importação"
        title="Importar planilhas"
        description="Substitui todos os dados atuais pelos arquivos exportados."
      />

      <div className={styles.grade}>
        <Card>
          <form className={styles.formulario} onSubmit={enviar}>
            <Alert variant="warning" title="Atenção: substituição total">
              A importação apaga cursos, alunos, matrículas e chamadas atuais
              antes de gravar os dados das planilhas. Um backup do banco é
              gerado automaticamente.
            </Alert>

            {erroLocal ? (
              <Alert variant="danger" title="Arquivos inválidos">
                {erroLocal}
              </Alert>
            ) : null}

            {erroApi ? (
              <Alert variant="danger" title="Não foi possível importar">
                {erroApi.message}
              </Alert>
            ) : null}

            <Field
              label="Arquivo de cadastro"
              htmlFor="arquivo-cadastro"
              hint="Planilha com os dados dos alunos (.xlsx)"
              required
            >
              <input
                ref={cadastro}
                id="arquivo-cadastro"
                type="file"
                accept=".xlsx"
                className={styles.arquivo}
                disabled={importar.isPending}
              />
            </Field>

            <Field
              label="Arquivo de chamadas"
              htmlFor="arquivo-chamadas"
              hint="Planilha com as presenças do mês (.xlsx)"
              required
            >
              <input
                ref={chamadas}
                id="arquivo-chamadas"
                type="file"
                accept=".xlsx"
                className={styles.arquivo}
                disabled={importar.isPending}
              />
            </Field>

            <div>
              <Button
                type="submit"
                iconLeft={<Icon name="upload" />}
                loading={importar.isPending}
              >
                Importar planilhas
              </Button>
            </div>
          </form>
        </Card>

        {resultado ? (
          <Card title="Resultado da importação">
            <ul className={styles.resumo}>
              {RESUMO.map((item) => (
                <li key={item.chave}>
                  <span>{item.rotulo}</span>
                  <strong>{resultado[item.chave]}</strong>
                </li>
              ))}
            </ul>
            {resultado.backup ? (
              <p className={styles.backup}>
                Backup gerado: <code>{resultado.backup}</code>
              </p>
            ) : null}
          </Card>
        ) : null}
      </div>
    </>
  );
}
