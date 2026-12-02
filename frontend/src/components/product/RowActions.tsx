import { Icon } from "../base/Icon";
import { IconButton } from "../base/IconButton";
import type { NomeIcone } from "../base/icones";
import styles from "./RowActions.module.css";

export interface AcaoLinha {
  rotulo: string;
  icone: NomeIcone;
  onClick: () => void;
  perigo?: boolean;
}

export interface RowActionsProps {
  acoes: AcaoLinha[];
  /** Nome do registro, usado na descrição do grupo. */
  alvo: string;
}

/** Ações de uma linha de tabela, com rótulo acessível em cada botão. */
export function RowActions({ acoes, alvo }: RowActionsProps) {
  return (
    <div className={styles.grupo} role="group" aria-label={`Ações para ${alvo}`}>
      {acoes.map((acao) => (
        <IconButton
          key={acao.rotulo}
          label={`${acao.rotulo} ${alvo}`}
          icon={<Icon name={acao.icone} size={16} />}
          variant={acao.perigo ? "danger" : "ghost"}
          size="sm"
          onClick={acao.onClick}
        />
      ))}
    </div>
  );
}
