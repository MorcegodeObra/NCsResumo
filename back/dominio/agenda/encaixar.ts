// Onde a tarefa entra na jornada (R7 a R12). Momentos em minutos, no relógio da obra (fuso.ts).
import { DIA, comecoDoDia, diaDaSemana } from "@/compartilhado/agenda/fuso";
import { JORNADA, LONGA, MAXIMA } from "./tempos";

export interface Intervalo {
  inicio: number;
  fim: number;
}
export type Encaixe = ({ situacao: "ok" } & Intervalo) | { situacao: "dividir" } | { situacao: "sem_espaco" };
export type Conferencia<T> = { situacao: "ok" } | { situacao: "conflito"; com: T[] } | { situacao: "fora_da_jornada" } | { situacao: "dividir" };

const cruza = (a: Intervalo, b: Intervalo) => a.inicio < b.fim && b.inicio < a.fim;
const util = (m: number) => diaDaSemana(m) >= 1 && diaDaSemana(m) <= 5;
const almoco = (dia: number): Intervalo => ({ inicio: dia + JORNADA.almoco.inicio, fim: dia + JORNADA.almoco.fim });

/** Primeiro espaço em que a tarefa cabe inteira, a partir de agora; nada existente é movido (R12). */
export function encaixar(duracao: number, ocupados: Intervalo[], aPartirDe: number): Encaixe {
  if (duracao > MAXIMA) return { situacao: "dividir" };
  const longa = duracao > LONGA;
  for (let d = 0, dia = comecoDoDia(aPartirDe); d <= 30; d++, dia += DIA) {
    if (!util(dia)) continue;
    const abre = dia + JORNADA.inicio;
    const inicio = Math.ceil(Math.max(abre, aPartirDe) / 15) * 15;
    if (longa && inicio > abre) continue;
    const bloqueios = longa ? ocupados : [...ocupados, almoco(dia)];
    const candidatos = longa ? [abre] : [inicio, ...bloqueios.map((b) => b.fim).filter((f) => f > inicio).sort((a, b) => a - b)];
    for (const c of candidatos) {
      const t = { inicio: c, fim: c + duracao };
      if (t.fim <= dia + JORNADA.fim && !bloqueios.some((b) => cruza(t, b))) return { situacao: "ok", ...t };
    }
  }
  return { situacao: "sem_espaco" };
}

/** Hora dita (R11): mostra o problema antes de gravar. */
export function conferir<T extends Intervalo>(inicio: number, duracao: number, ocupados: T[], agora: number): Conferencia<T> {
  if (duracao > MAXIMA) return { situacao: "dividir" };
  const t = { inicio, fim: inicio + duracao };
  const com = ocupados.filter((o) => cruza(t, o));
  if (com.length) return { situacao: "conflito", com };
  const dia = comecoDoDia(inicio);
  const dentro =
    util(dia) &&
    inicio >= agora &&
    inicio >= dia + JORNADA.inicio &&
    t.fim <= dia + JORNADA.fim &&
    (duracao > LONGA || !cruza(t, almoco(dia)));
  return dentro ? { situacao: "ok" } : { situacao: "fora_da_jornada" };
}

const dez = (m: number) => Math.ceil(m / 10) * 10;
/** Ao concluir (R25): termina agora, nos próximos 10 min; começa pelo tempo real, mas não antes do fim da última concluída. */
export function horarioReal(agora: number, tempoReal: number, fimsConcluidas: number[]): Intervalo {
  const fim = dez(agora);
  const ultima = Math.max(-Infinity, ...fimsConcluidas.map(dez).filter((f) => f < fim));
  return { inicio: Math.max(fim - tempoReal, ultima), fim };
}
