import { Link } from "react-router-dom";
import { Alert } from "../components/base/Alert";
import { Icon } from "../components/base/Icon";
import { Card } from "../components/layout/Card";
import { PageHeader } from "../components/layout/PageHeader";
import { useApiQuery } from "../hooks/useApi";
import styles from "./Inicio.module.css";

interface Saude {
  ok: boolean;
  versao: string;
}

export function InicioPage() {
  const saude = useApiQuery<Saude>(["saude"], "/api/health");

  return (
    <>
      <PageHeader
        trilha="Migração"
        title="Nova interface"
        description="O React está sendo montado tela por tela. Enquanto isso, a interface antiga continua funcionando normalmente."
      />

      <div className={styles.grade}>
        <Alert variant="info" title="Fase 2 concluída">
          Biblioteca de componentes pronta e documentada em{" "}
          <Link to="/design-system">Design system</Link>. Nenhuma tela de
          negócio foi migrada ainda.
        </Alert>

        <Card title="Conexão com o Flask">
          {saude.isPending ? (
            <p className={styles.estado}>Verificando a API…</p>
          ) : saude.isError ? (
            <Alert variant="danger" title="API indisponível">
              O Flask não respondeu em <code>/api/health</code>. Em
              desenvolvimento, confirme que ele está rodando na porta 5000.
            </Alert>
          ) : (
            <p className={styles.ok}>
              <Icon name="check" size={18} />
              API respondendo — versão {saude.data.versao}
            </p>
          )}
        </Card>

        <Card title="Próximos passos">
          <ol className={styles.lista}>
            <li>Tela de alunos como piloto, com API JSON (Fase 3).</li>
            <li>Demais telas, uma por vez, mantendo o sistema no ar.</li>
            <li>React na raiz e remoção da interface antiga (Fase 5).</li>
          </ol>
        </Card>
      </div>
    </>
  );
}
