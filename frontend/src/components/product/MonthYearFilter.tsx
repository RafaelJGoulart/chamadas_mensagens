import { Select } from "../form/Select";
import styles from "./MonthYearFilter.module.css";

export interface MesOpcao {
  valor: number;
  nome: string;
}

export interface MonthYearFilterProps {
  mes: number;
  ano: number;
  onChange: (valor: { mes: number; ano: number }) => void;
  meses: MesOpcao[];
  /** Anos disponíveis; por padrão, os 6 últimos. */
  anos?: number[];
  idPrefixo?: string;
  rotulo?: string;
}

export function MonthYearFilter({
  mes,
  ano,
  onChange,
  meses,
  anos,
  idPrefixo = "filtro",
  rotulo = "Mês e ano",
}: MonthYearFilterProps) {
  const anoAtual = new Date().getFullYear();
  const listaAnos =
    anos ?? Array.from({ length: 6 }, (_, indice) => anoAtual - indice);

  return (
    <div className={styles.grupo} role="group" aria-label={rotulo}>
      <label className={styles.campo}>
        <span className={styles.rotulo}>Mês</span>
        <Select
          value={mes}
          onChange={(evento) =>
            onChange({ mes: Number(evento.target.value), ano })
          }
          id={`${idPrefixo}-mes`}
        >
          {meses.map((opcao) => (
            <option key={opcao.valor} value={opcao.valor}>
              {opcao.nome}
            </option>
          ))}
        </Select>
      </label>

      <label className={styles.campo}>
        <span className={styles.rotulo}>Ano</span>
        <Select
          value={ano}
          onChange={(evento) =>
            onChange({ mes, ano: Number(evento.target.value) })
          }
          id={`${idPrefixo}-ano`}
        >
          {listaAnos.map((valor) => (
            <option key={valor} value={valor}>
              {valor}
            </option>
          ))}
        </Select>
      </label>
    </div>
  );
}
