// Números da página Início (specs/011 R20 a R24, contracts/api.md). Pura: recebe "hoje" e os dados já lidos.
import type { PacoteVisao } from "@/compartilhado/dominio/tipos";
import type { CelulaRonda } from "@/compartilhado/obra/tipos";
import { CELULAS, PAVIMENTOS } from "@/compartilhado/obra/catalogo";
import { indexar, situacao } from "@/compartilhado/obra/cadeia";
import type { RespostaInicio } from "@/compartilhado/dominio/inicio";
export type { RespostaInicio };

const DIA = 864e5;
const SEMANAS = 12;
const diaMs = (dia: string) => Date.parse(`${dia}T00:00:00Z`);
const diaIso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Dia em São Paulo de um instante UTC. shortcut: fuso fixo -3 h (sem horário de verão desde 2019), como o diaSP da Ronda. */
export const diaEmSP = (iso: string) => diaIso(Date.parse(iso) - 3 * 3600e3);
/** Segunda-feira da semana do dia (a semana vai de segunda a domingo). */
export const segunda = (dia: string) => diaIso(diaMs(dia) - ((new Date(diaMs(dia)).getUTCDay() + 6) % 7) * DIA);

export interface EntradaInicio {
  pacotes: PacoteVisao[];
  /** Dia (aaaa-mm-dd) em que cada NC abriu. */
  abertas: string[];
  /** Instantes de conclusão, com quantas NCs cada um concluiu (research.md "Concluídas por semana"). */
  concluidas: { em: string; n: number }[];
  celulas?: CelulaRonda[];
  tarefasHoje?: { total: number; pendentes: number } | null;
}
export function resumoInicio(e: EntradaInicio, hoje: string): RespostaInicio {
  const pendentes = e.pacotes.filter((p) => !p.arquivadoEm && p.coluna !== "concluido");
  const estaSemana = segunda(hoje);
  const semanas = Array.from({ length: SEMANAS }, (_, i) => ({ inicio: diaIso(diaMs(estaSemana) - (SEMANAS - 1 - i) * 7 * DIA), abertas: 0, concluidas: 0 }));
  const daSemana = new Map(semanas.map((s) => [s.inicio, s]));
  for (const dia of e.abertas) {
    const s = daSemana.get(segunda(dia));
    if (s) s.abertas++;
  }
  let concluidasSemana = 0;
  for (const { em, n } of e.concluidas) {
    const dia = diaEmSP(em);
    const s = daSemana.get(segunda(dia));
    if (s) s.concluidas += n;
    if (dia >= estaSemana && dia <= hoje) concluidasSemana += n;
  }
  const r: RespostaInicio = {
    cartoes: {
      abertas: pendentes.reduce((t, p) => t + p.ncs.length, 0),
      urgentes: pendentes.filter((p) => p.urgente).reduce((t, p) => t + p.ncs.length, 0),
      concluidasSemana,
      ...(e.tarefasHoje ? { tarefasHoje: e.tarefasHoje } : {}),
    },
    semanas,
    antigas: pendentes
      .filter((p) => p.abertoEm && p.ncs.length)
      .sort((a, b) => a.abertoEm!.localeCompare(b.abertoEm!))
      .slice(0, 5)
      .map((p) => ({ codigo: p.codigo, local: [p.tarefa, p.bloco, p.pavimento].join(" · "), dias: Math.round((diaMs(hoje) - diaMs(p.abertoEm!)) / DIA) })),
  };
  if (e.celulas) {
    const idx = indexar(e.celulas);
    r.pavimentos = PAVIMENTOS.map((pavimento) => {
      const doPav = CELULAS.filter((l) => l.pavimento === pavimento);
      return { pavimento, concluidas: doPav.filter((l) => situacao(l, idx, 0).k === "ok").length, total: doPav.length };
    });
  }
  return r;
}
