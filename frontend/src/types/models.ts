/** Tipos compartilhados do domínio (espelham o banco e a API). */

export type EstadoPresenca = "ausente" | "frequente" | "reposicao";

export interface AlunoResumo {
  id: number;
  nome: string;
  flag_coordenacao?: boolean;
}

export interface ChamadaResumo {
  id: number;
  data: string; // YYYY-MM-DD
  conteudo?: string | null;
  observacao?: string | null;
}

export interface CelulaPresenca {
  chamada_id: number;
  aluno_id: number;
  estado: EstadoPresenca;
}

export interface LinhaMatriz {
  aluno: AlunoResumo;
  estados: EstadoPresenca[];
  percentual: number | null;
  total: number;
}

export interface MateriaResumo {
  id: number;
  nome: string;
}
