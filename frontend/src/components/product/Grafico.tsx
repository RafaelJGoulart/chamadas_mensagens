import ReactApexChart from "react-apexcharts";
import type { ApexOptions } from "apexcharts";
import { useTemaAtual } from "../../hooks/useTemaAtual";
import styles from "./Grafico.module.css";

export type TipoGrafico =
  | "line"
  | "area"
  | "bar"
  | "pie"
  | "donut"
  | "radialBar"
  | "scatter"
  | "bubble"
  | "heatmap"
  | "polarArea"
  | "radar"
  | "treemap";

export interface GraficoProps {
  tipo: TipoGrafico;
  series: ApexOptions["series"];
  /** Opções extras mescladas com o tema e os padrões do projeto. */
  opcoes?: ApexOptions;
  altura?: number | string;
  /** Texto acessível que descreve o gráfico. */
  rotulo: string;
}

interface Paleta {
  marca: string;
  marcaSuave: string;
  verde: string;
  amarelo: string;
  vermelho: string;
  azul: string;
  neutro: string;
  texto: string;
  textoForte: string;
  grade: string;
  fundo: string;
}

const PALETAS: Record<"claro" | "escuro", Paleta> = {
  claro: {
    marca: "#2563eb",
    marcaSuave: "#93c5fd",
    verde: "#16a34a",
    amarelo: "#b7791f",
    vermelho: "#d1362f",
    azul: "#0d6efd",
    neutro: "#94a3b8",
    texto: "#4b5a6e",
    textoForte: "#131c2b",
    grade: "#dde4ee",
    fundo: "#ffffff",
  },
  escuro: {
    marca: "#6b9bff",
    marcaSuave: "#3b5f9e",
    verde: "#34d070",
    amarelo: "#e2b04a",
    vermelho: "#f26d65",
    azul: "#0d6efd",
    neutro: "#6e7f94",
    texto: "#a2b1c3",
    textoForte: "#e7eef8",
    grade: "#263241",
    fundo: "#131b26",
  },
};

/** Cores do tema para uso nas opções de cada gráfico. */
export function coresDoGrafico(tema: "claro" | "escuro"): Paleta {
  return PALETAS[tema];
}

type Registro = Record<string, unknown>;

function ehObjeto(valor: unknown): valor is Registro {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

function mesclar(base: Registro, extra?: Registro): Registro {
  if (!extra) {
    return base;
  }
  const resultado: Registro = { ...base };
  for (const [chave, valor] of Object.entries(extra)) {
    const atual = resultado[chave];
    resultado[chave] =
      ehObjeto(atual) && ehObjeto(valor)
        ? mesclar(atual, valor)
        : valor;
  }
  return resultado;
}

export function Grafico({
  tipo,
  series,
  opcoes,
  altura = 280,
  rotulo,
}: GraficoProps) {
  const tema = useTemaAtual();
  const cores = PALETAS[tema];
  const modoApex = tema === "escuro" ? "dark" : "light";

  const reduzirMovimento =
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

  const padrao: ApexOptions = {
    chart: {
      type: tipo,
      background: "transparent",
      toolbar: { show: false },
      zoom: { enabled: false },
      fontFamily: '"Figtree", system-ui, -apple-system, sans-serif',
      foreColor: cores.texto,
      animations: {
        enabled: !reduzirMovimento,
        speed: 350,
      },
    },
    colors: [cores.marca, cores.verde, cores.amarelo, cores.vermelho],
    theme: { mode: modoApex },
    dataLabels: { enabled: false },
    stroke: { curve: "smooth", width: 2 },
    grid: {
      borderColor: cores.grade,
      strokeDashArray: 4,
      padding: { left: 8, right: 8 },
    },
    legend: {
      labels: { colors: cores.texto },
      markers: { size: 6 },
      itemMargin: { horizontal: 10 },
    },
    tooltip: { theme: modoApex },
    xaxis: {
      labels: { style: { colors: cores.texto, fontSize: "12px" } },
      axisBorder: { color: cores.grade },
      axisTicks: { color: cores.grade },
    },
    yaxis: {
      labels: { style: { colors: cores.texto, fontSize: "12px" } },
    },
    plotOptions: {
      bar: {
        borderRadius: 6,
        borderRadiusApplication: "end",
        columnWidth: "48%",
      },
      pie: {
        donut: {
          labels: {
            value: {
              color: cores.textoForte,
              fontSize: "22px",
              fontWeight: 600,
            },
            name: {
              color: cores.texto,
              fontSize: "12px",
            },
            total: {
              color: cores.textoForte,
            },
          },
        },
      },
    },
  };

  const opcoesFinais = mesclar(
    padrao as Registro,
    opcoes as Registro | undefined,
  ) as ApexOptions;

  return (
    <div className={styles.grafico} role="img" aria-label={rotulo}>
      <ReactApexChart
        key={tema}
        type={tipo}
        height={altura}
        width="100%"
        series={series}
        options={opcoesFinais}
      />
    </div>
  );
}
