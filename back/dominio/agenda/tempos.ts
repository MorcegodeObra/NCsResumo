// Tempos padrão e jornada (spec.md, "Tempos padrão" e R7).
import { semAcento } from "@/compartilhado/dominio/normalizar";
import type { BaseAgenda } from "@/compartilhado/agenda/tipos";

export const JORNADA = { inicio: 8 * 60, fim: 17 * 60, almoco: { inicio: 12 * 60, fim: 13 * 60 } };
/** Acima disso a tarefa começa às 8h e pode passar pelo almoço (R10). */
export const LONGA = 4 * 60;
/** Acima disso o site pede para dividir (R10). */
export const MAXIMA = 9 * 60;

export interface TipoTarefa {
  nome: string;
  minutos: number;
  base: BaseAgenda;
}

const F = "fiscalizacoes" as const;
const A = "administrativas" as const;

// Do mais específico ao mais geral (plan.md, "Interpretação"); compara sem acento e em minúsculas.
const TIPOS: [RegExp[], TipoTarefa][] = [
  [[/\bmedica/], { nome: "Fichas de medição", minutos: 225, base: A }],
  [[/\bncs?\b/], { nome: "Reconferir NCs", minutos: 45, base: F }],
  [[/\btreina/], { nome: "Treinamento", minutos: 60, base: F }],
  [[/\b(reuniao|alinhamento)/], { nome: "Reunião ou alinhamento", minutos: 60, base: A }],
  [[/\borganizar/], { nome: "Organizar o próximo dia", minutos: 45, base: A }],
  [[/\b(montar|fazer)\b.*\bficha/], { nome: "Montar ficha", minutos: 30, base: A }],
  [[/\bmarcacao/], { nome: "Marcação de alvenaria", minutos: 45, base: F }],
  [[/\b(medidas|esquadro|prumo)\b/], { nome: "Medidas, esquadro e prumo", minutos: 90, base: F }],
  [[/\b(fiscalizacao|completa)\b/, /\balvenaria/], { nome: "Fiscalização completa de alvenaria", minutos: 300, base: F }],
  [[/\bgraute/], { nome: "Graute", minutos: 75, base: F }],
  [[/\bchumbamento/], { nome: "Chumbamento", minutos: 60, base: F }],
  [[/\blajes?\b/], { nome: "Laje", minutos: 75, base: F }],
  [[/\bconcret/], { nome: "Concretagem", minutos: 60, base: F }],
  [[/\b(eletric|hidraulic|gas\b)/], { nome: "Elétrica, hidráulica ou gás", minutos: 60, base: F }],
  [[/\balvenaria/], { nome: "Alvenaria", minutos: 60, base: F }],
];

export const NAO_RECONHECIDA = { minutos: 60, base: A };

/** Tipo da tarefa pelo texto; null quando nenhuma palavra bate (60 min, Administrativas). */
export function tipoDaTarefa(texto: string): TipoTarefa | null {
  const t = semAcento(texto).toLowerCase();
  return TIPOS.find(([padroes]) => padroes.every((p) => p.test(t)))?.[1] ?? null;
}
