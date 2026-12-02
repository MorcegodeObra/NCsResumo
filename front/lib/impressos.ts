import { dataBR } from "@/compartilhado/dominio/datas";
import type { PacoteVisao } from "@/compartilhado/dominio/tipos";

const CHAVE = "nc-impressos";
type Impressos = Record<string, string>; // código → quando foi impresso (ISO)

// shortcut: guardado só neste aparelho; se mais de um computador imprimir, passar para o banco.
export function lerImpressos(): Impressos {
  try {
    return JSON.parse(localStorage.getItem(CHAVE) ?? "{}");
  } catch {
    return {};
  }
}

export function marcarImpressos(codigos: string[], agora = new Date().toISOString()): Impressos {
  const m = { ...lerImpressos(), ...Object.fromEntries(codigos.map((c) => [c, agora])) };
  localStorage.setItem(CHAVE, JSON.stringify(m));
  return m;
}

/** Impresso e sem NC nova depois disso: card que ganhou NC volta a "não impresso". */
export const jaImpresso = (p: PacoteVisao, m: Impressos) => !!m[p.codigo] && (p.recenteEm ?? "") <= m[p.codigo];

/** Dia (no fuso da obra, AAAA-MM-DD) em que entrou a NC mais nova do card; `de`/`até` vazios não limitam. */
export function noPeriodo(p: PacoteVisao, de: string, ate: string): boolean {
  if (!de && !ate) return true;
  if (!p.recenteEm) return false;
  const dia = dataBR(p.recenteEm).split("/").reverse().join("-");
  return (!de || dia >= de) && (!ate || dia <= ate);
}
