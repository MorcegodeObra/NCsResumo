import { semAcento } from "@/compartilhado/dominio/normalizar";

// Grupos da obra; a ordem importa ("Grauteamento da alvenaria" é Graute, não Alvenaria).
const GRUPOS: [string, RegExp][] = [
  ["Graute", /graute/],
  ["Alvenaria", /alvenaria/],
  ["Concretagem", /concret/],
  ["Industrialização", /industrializa/],
  ["Elétrica", /eletric/],
  ["Hidráulica e esgoto", /hidraul|esgoto|pluvial/],
];

/** Serviço para o filtro: o grupo, se houver; senão o próprio serviço do card. */
export function grupoDoServico(tarefa: string): string {
  const s = semAcento(tarefa).toLowerCase();
  return GRUPOS.find(([, re]) => re.test(s))?.[0] ?? tarefa;
}
