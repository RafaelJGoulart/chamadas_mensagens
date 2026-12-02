const NOMES_DIA: Record<string, string> = {
  segunda: "Segunda",
  terca: "Terça",
  quarta: "Quarta",
  quinta: "Quinta",
  sexta: "Sexta",
  sabado: "Sábado",
  domingo: "Domingo",
};

/** Converte o dia salvo no banco ("terca") no rótulo exibido ("Terça"). */
export function nomeDia(dia: string): string {
  return NOMES_DIA[dia] ?? dia;
}

/** Formata o intervalo de horário; horário final é opcional. */
export function formatarHorario(
  inicio: string | null,
  fim: string | null,
): string {
  if (!inicio) {
    return "—";
  }
  return fim ? `${inicio} às ${fim}` : inicio;
}
