// Texto ditado + agora → tarefa entendida (R2 a R4). Sem IA: expressões fixas, do mais específico ao mais geral.
import type { BaseAgenda } from "@/compartilhado/agenda/tipos";
import { DIA, comecoDoDia, diaDaSemana, inicioDoDia } from "@/compartilhado/agenda/fuso";
import { NAO_RECONHECIDA, tipoDaTarefa } from "./tempos";

export interface Entendida {
  titulo: string;
  tipo: string | null;
  base: BaseAgenda;
  duracao: number;
  duracaoDita: boolean;
  /** Começo do dia dito (momento), ou null. Hora dita sem dia vale hoje. */
  dia: number | null;
  /** Minuto do dia dito, ou null. */
  hora: number | null;
}

// Fronteira de palavra que entende acento (\b do JS não entende).
const B = String.raw`(?<![\p{L}\p{N}])`;
const E = String.raw`(?![\p{L}\p{N}])`;
const re = (s: string) => new RegExp(B + s + E, "iu");

const NUMEROS: Record<string, number> = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, três: 3, quatro: 4, cinco: 5 };
const num = (s: string) => NUMEROS[s.toLowerCase()] ?? Number(s.replace(",", "."));

const DURACOES: [RegExp, (m: RegExpMatchArray) => number][] = [
  [
    re(String.raw`(\d+(?:[.,]\d+)?|uma?|dois|duas|tr[eê]s|quatro|cinco)\s*(?:horas?|hrs?)(?:\s+e\s+(?:(meia)|(\d+)\s*min(?:utos?)?))?`),
    (m) => num(m[1]) * 60 + (m[2] ? 30 : Number(m[3] ?? 0)),
  ],
  [re(String.raw`meia\s+hora`), () => 30],
  [re(String.raw`(\d+)\s*min(?:utos?)?`), (m) => Number(m[1])],
];

const PREFIXO_HORA = String.raw`(?:[àa]s|a\s+partir\s+das)`;
const HORAS: [RegExp, (m: RegExpMatchArray) => number | null][] = [
  // "14h", "14:30", "às 15h45", "16h e meia"
  [re(String.raw`(?:${PREFIXO_HORA}\s+)?(\d{1,2})(?:h|:)(\d{2})?(\s+e\s+meia)?`), (m) => hm(m[1], m[2], m[3])],
  // "às 9", "às 9 e meia": só de 6 a 20, porque "as 3 lajes" não é hora
  [re(String.raw`${PREFIXO_HORA}\s+(\d{1,2})(\s+e\s+meia)?`), (m) => (+m[1] >= 6 && +m[1] <= 20 ? hm(m[1], undefined, m[2]) : null)],
];
function hm(h: string, min?: string, meia?: string): number | null {
  const v = Number(h) * 60 + (meia ? 30 : Number(min ?? 0));
  return Number(h) < 24 && Number(min ?? 0) < 60 ? v : null;
}

const SEMANA = ["domingo", "segunda", "terca", "quarta", "quinta", "sexta", "sabado"];
const DIAS: [RegExp, (m: RegExpMatchArray, hoje: number) => number | null][] = [
  [re(String.raw`depois\s+de\s+amanh[ãa]`), (_, hoje) => hoje + 2 * DIA],
  [re(String.raw`amanh[ãa]`), (_, hoje) => hoje + DIA],
  [re(String.raw`hoje`), (_, hoje) => hoje],
  [
    re(String.raw`(?:n[ao]\s+)?(segunda|ter[çc]a|quarta|quinta|sexta|s[áa]bado|domingo)(?:[-\s]feira)?`),
    (m, hoje) => {
      const alvo = SEMANA.indexOf(m[1].toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""));
      return hoje + ((alvo - diaDaSemana(hoje) + 7) % 7) * DIA; // sempre o próximo; o de hoje é hoje
    },
  ],
  [
    re(String.raw`(?:dia\s+)?(\d{1,2})\/(\d{1,2})(?:\/(\d{4}|\d{2}))?`),
    (m, hoje) => {
      const [d, mes] = [Number(m[1]), Number(m[2])];
      if (d < 1 || d > 31 || mes < 1 || mes > 12) return null;
      const anoHoje = new Date(hoje * 60_000).getUTCFullYear();
      const em = (ano: number) => inicioDoDia(`${ano}-${String(mes).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
      if (m[3]) return em(m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]));
      return em(anoHoje) < hoje ? em(anoHoje + 1) : em(anoHoje); // sem ano: a próxima vez que a data vem
    },
  ],
];

/** Tira do texto o primeiro trecho que alguma expressão aceita. */
function extrair<T>(texto: { v: string }, regras: [RegExp, (m: RegExpMatchArray) => T | null][]): T | null {
  for (const [r, valor] of regras) {
    const m = texto.v.match(r);
    const v = m ? valor(m) : null;
    if (m && v !== null && !Number.isNaN(v)) {
      texto.v = texto.v.slice(0, m.index) + " " + texto.v.slice(m.index! + m[0].length);
      return v;
    }
  }
  return null;
}

function limpar(s: string): string {
  const t = s
    .replace(/\s+/g, " ")
    .replace(/\s+([,;.])/g, "$1")
    .replace(/([,;.])(?:\s*[,;.])+/g, "$1")
    .replace(/^[\s,;.\-]+|[\s,;.\-]+$/g, "");
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export function interpretar(texto: string, agora: number): Entendida {
  const hoje = comecoDoDia(agora);
  const t = { v: texto };
  const duracao = extrair(t, DURACOES);
  const hora = extrair(t, HORAS);
  const dia = extrair(t, DIAS.map(([r, f]) => [r, (m: RegExpMatchArray) => f(m, hoje)] as [RegExp, (m: RegExpMatchArray) => number | null]));
  const titulo = limpar(t.v) || limpar(texto);
  const tipo = tipoDaTarefa(titulo);
  return {
    titulo,
    tipo: tipo?.nome ?? null,
    base: tipo?.base ?? NAO_RECONHECIDA.base,
    duracao: duracao ?? tipo?.minutos ?? NAO_RECONHECIDA.minutos,
    duracaoDita: duracao !== null,
    dia: dia ?? (hora !== null ? hoje : null),
    hora,
  };
}
