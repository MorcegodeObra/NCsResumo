// Situação e cadeia de liberação da Ronda (specs/009 R4, revisão de 11/12/2026).
// Pura: recebe as células e o dia de hoje; não lê o relógio.
import { PAVIMENTOS, chave, noCatalogo } from "./catalogo";
import type { CelulaRonda, LocalRonda, Situacao } from "./tipos";

// Serviço → de quem depende, pelo índice do pavimento (0 = Radier, 1 = Térreo… 5 = Cobertura).
const DEPENDE: Record<string, (p: number) => [servico: string, pavimento: number][]> = {
  Radier: () => [],
  Laje: (p) => [["Graute", p - 1]],
  Alvenaria: (p) => (p === 1 ? [["Radier", 0]] : [["Laje", p]]),
  "Elétrica na alvenaria": (p) => [["Alvenaria", p]],
  "Chumbamento de caixas e quadros": (p) => [["Alvenaria", p]],
  Graute: (p) => (p === 5 ? [["Alvenaria", p]] : [["Elétrica na alvenaria", p]]), // a Cobertura não tem elétrica; o chumbamento não segura o graute
  Gás: (p) => [["Laje", p + 1]],
  Hidrossanitário: (p) => [["Laje", p + 1]],
  Shaft: (p) => [["Hidrossanitário", p]],
  "Reboco interno": (p) => [["Chumbamento de caixas e quadros", p], ["Gás", p], ["Hidrossanitário", p], ["Shaft", p]],
  "Reboco externo": (p) => (p === 5 ? [["Graute", p]] : [["Gás", p]]), // a Cobertura não tem gás: o graute libera o emboço
  Cerâmica: (p) => [["Reboco interno", p]],
  "Textura da fachada": (p) => [["Reboco externo", p]],
};

/** De quem a célula depende: Radier ou Laje → Alvenaria → Elétrica → Graute → Laje de cima → Gás e Hidro de baixo → Shaft → Reboco → Cerâmica e Textura. */
export function antecessores(l: LocalRonda): LocalRonda[] {
  const p = PAVIMENTOS.indexOf(l.pavimento);
  return (DEPENDE[l.servico]?.(p) ?? []).map(([servico, q]) => ({ bloco: l.bloco, pavimento: PAVIMENTOS[q], servico })).filter(noCatalogo);
}

const lista = (nomes: string[]) => (nomes.length > 1 ? `${nomes.slice(0, -1).join(", ")} e ${nomes.at(-1)}` : nomes[0]);
/** "Gás, Hidrossanitário e Shaft (Térreo)"; o Radier dispensa o pavimento. Os antecessores de uma célula ficam todos no mesmo pavimento. */
const aguarda = (ls: LocalRonda[]) => `${lista(ls.map((l) => l.servico))}${ls[0].servico === ls[0].pavimento ? "" : ` (${ls[0].pavimento})`}`;

/** Dia (desde 1970) no relógio da obra, UTC-3. */
export const diaSP = (iso: string) => Math.floor((Date.parse(iso) - 3 * 3600e3) / 864e5);

const zerada = (l: LocalRonda): CelulaRonda => ({ ...l, obra: 0, fvs: 0, fiscalizacao: 0, naoConformes: 0, mudouEm: null });
export type IndiceRonda = Map<string, CelulaRonda>;
export const indexar = (celulas: CelulaRonda[]): IndiceRonda => new Map(celulas.map((c) => [chave(c), c]));
const ler = (idx: IndiceRonda, l: LocalRonda) => idx.get(chave(l)) ?? zerada(l);
const pronta = (c: CelulaRonda) => c.obra === 2 && c.fvs === 1 && c.fiscalizacao === 1;

export function situacao(l: LocalRonda, idx: IndiceRonda, hoje: number): Situacao {
  const c = ler(idx, l);
  const d = c.mudouEm ? Math.max(0, hoje - diaSP(c.mudouEm)) : null;
  const dias = d === null ? "" : ` · ${d} d`;
  const vez = c.naoConformes > 1 ? ` (${c.naoConformes}ª vez)` : "";
  if (pronta(c)) return { k: "ok", t: "Concluído" };
  if (c.fvs === 2) return { k: "nc", t: `NC qualidade${vez}` };
  if (c.fiscalizacao === 2) return { k: "nc", t: `NC fiscalização${vez}` };
  if (c.obra === 2) return c.fvs !== 1 ? { k: "aq", t: `Aguardando qualidade${dias}`, d } : { k: "af", t: `Aguardando fiscalização${dias}`, d };
  if (c.obra === 1) return { k: "and", t: "Em execução" };
  if (!DEPENDE[l.servico]) return { k: "", t: "" };
  const faltam = antecessores(l).filter((a) => !pronta(ler(idx, a)));
  return faltam.length ? { k: "bq", t: `Bloqueado: aguarda ${aguarda(faltam)}` } : { k: "lib", t: "Liberado" };
}
