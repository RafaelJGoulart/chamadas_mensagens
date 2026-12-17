/** Tipos compartilhados do domínio (espelham o banco e a API). */

export type EstadoPresenca =
  | "ausente"
  | "frequente"
  | "reposicao"
  | "transferencia";

export interface AlunoResumo {
  id: number;
  nome: string;
  flag_coordenacao?: boolean;
}

export interface Aluno {
  id: number;
  nome: string;
  telefone: string | null;
  celular: string | null;
  comercial: string | null;
  responsavel: string | null;
  status: "ativo" | "inativo";
  flag_coordenacao: boolean;
  data_matricula: string | null;
}

export interface CursoOpcao {
  id: number;
  nome: string;
  descricao: string | null;
}

export interface Curso extends CursoOpcao {
  turmas: number;
}

export interface TurmaOpcao {
  id: number;
  nome: string;
  dia_semana: string;
  horario_inicio: string | null;
  horario_fim: string | null;
  ativa: boolean;
  alunos?: number;
  curso: CursoOpcao | null;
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
  /** Situação da reposição por célula (só se aplica a transferência). */
  reposicoes_pendentes?: boolean[];
  percentual: number | null;
  total: number;
}

export interface MateriaResumo {
  id: number;
  nome: string;
}
