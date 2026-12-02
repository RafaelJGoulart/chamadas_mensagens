import { Link } from "react-router-dom";
import { Alert } from "../components/base/Alert";
import { Badge } from "../components/base/Badge";
import { Button } from "../components/base/Button";
import { Icon } from "../components/base/Icon";
import type { NomeIcone } from "../components/base/icones";
import { Card } from "../components/layout/Card";
import { EmptyState } from "../components/layout/EmptyState";
import { PageHeader } from "../components/layout/PageHeader";
import styles from "./DesignSystem.module.css";

const CORES = [
  ["--brand", "Marca"],
  ["--brand-soft", "Marca suave"],
  ["--ok", "Sucesso"],
  ["--warn", "Atenção"],
  ["--err", "Erro"],
  ["--info", "Informação"],
  ["--text", "Texto"],
  ["--text-2", "Texto 2"],
  ["--surface", "Superfície"],
  ["--surface-2", "Superfície 2"],
  ["--border", "Borda"],
] as const;

const ICONES_EXEMPLO: NomeIcone[] = [
  "users",
  "user",
  "calendar",
  "clipboard",
  "check-square",
  "message-circle",
  "phone",
  "upload",
  "download",
  "trash-2",
  "edit",
  "search",
];

export function DesignSystemPage() {
  return (
    <>
      <PageHeader
        trilha="Referência"
        title="Design system"
        description="Componentes base do novo front-end. Serve para conferir estados, contraste e tamanhos antes de migrar as telas."
        actions={
          <Link to="/">
            <Button variant="secondary" iconLeft={<Icon name="arrow-left" />}>
              Voltar ao início
            </Button>
          </Link>
        }
      />

      <div className={styles.secoes}>
        <Card title="Cores">
          <div className={styles.cores}>
            {CORES.map(([variavel, nome]) => (
              <div key={variavel} className={styles.cor}>
                <span
                  className={styles.amostra}
                  style={{ background: `var(${variavel})` }}
                />
                <div>
                  <strong>{nome}</strong>
                  <code>{variavel}</code>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Tipografia">
          <div className={styles.tipografia}>
            <h1>Título de página</h1>
            <h2>Título de seção</h2>
            <h3>Subtítulo</h3>
            <p>
              Texto corrido em Figtree. A fonte é embarcada no projeto, então
              funciona sem internet.
            </p>
            <p className={styles.secundario}>
              Texto de apoio, usado em descrições e legendas.
            </p>
            <p className={styles.legenda}>Legenda e metadados</p>
          </div>
        </Card>

        <Card title="Botões">
          <div className={styles.grupo}>
            <div className={styles.linha}>
              <Button>Primário</Button>
              <Button variant="secondary">Secundário</Button>
              <Button variant="ghost">Fantasma</Button>
              <Button variant="danger">Perigo</Button>
            </div>
            <div className={styles.linha}>
              <Button size="sm">Pequeno</Button>
              <Button size="md">Médio</Button>
              <Button size="lg">Grande</Button>
            </div>
            <div className={styles.linha}>
              <Button loading>Carregando</Button>
              <Button disabled>Desabilitado</Button>
              <Button
                variant="secondary"
                iconLeft={<Icon name="plus-circle" />}
              >
                Com ícone
              </Button>
              <Button variant="ghost" aria-label="Editar exemplo" title="Editar">
                <Icon name="edit" />
              </Button>
            </div>
          </div>
        </Card>

        <Card title="Etiquetas e avisos">
          <div className={styles.grupo}>
            <div className={styles.linha}>
              <Badge variant="success">Frequente</Badge>
              <Badge variant="warning">Atenção</Badge>
              <Badge variant="danger">Ausente</Badge>
              <Badge variant="info">Reposição</Badge>
              <Badge variant="neutral">Neutro</Badge>
            </div>
            <Alert variant="success" title="Tudo certo">
              As presenças foram salvas.
            </Alert>
            <Alert variant="warning" title="Confira antes de continuar">
              Esta turma ainda não tem chamadas neste mês.
            </Alert>
            <Alert variant="danger" title="Não foi possível salvar">
              Verifique os campos destacados.
            </Alert>
            <Alert variant="info">Novidade: a interface está em migração.</Alert>
          </div>
        </Card>

        <Card title="Estados vazios">
          <EmptyState
            icon={<Icon name="users" size={22} />}
            title="Nenhum aluno encontrado"
            description="Ajuste a busca ou cadastre um novo aluno para começar."
            action={
              <Button iconLeft={<Icon name="plus-circle" />}>Novo aluno</Button>
            }
          />
        </Card>

        <Card title="Ícones">
          <div className={styles.icones}>
            {ICONES_EXEMPLO.map((nome) => (
              <div key={nome} className={styles.icone}>
                <Icon name={nome} size={20} />
                <code>{nome}</code>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}
