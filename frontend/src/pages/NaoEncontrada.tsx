import { Link, useLocation } from "react-router-dom";
import { Button } from "../components/base/Button";
import { Icon } from "../components/base/Icon";
import { EmptyState } from "../components/layout/EmptyState";
import { PageHeader } from "../components/layout/PageHeader";
import { Card } from "../components/layout/Card";

export function NaoEncontradaPage() {
  const local = useLocation();

  return (
    <>
      <PageHeader trilha="Navegação" title="Tela ainda não migrada" />
      <Card>
        <EmptyState
          icon={<Icon name="layers" size={22} />}
          title={`Nada por aqui em ${local.pathname}`}
          description="Esta tela ainda está na interface antiga. Ela será migrada em uma das próximas fases."
          action={
            <Link to="/">
              <Button variant="secondary" iconLeft={<Icon name="arrow-left" />}>
                Voltar ao início
              </Button>
            </Link>
          }
        />
      </Card>
    </>
  );
}
