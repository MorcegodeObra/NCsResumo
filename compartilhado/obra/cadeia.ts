// Situação e cadeia de liberação da Ronda (specs/009 R4), igual a referencia/logica-cadeia.js.
// Pura: recebe as células e o dia de hoje; não lê o relógio.
import { CELULAS, PAVIMENTOS, SERVICOS, chave } from "./catalogo";
import type { CelulaRonda, LocalRonda, Situacao } from "./tipos";

type Papel = "C" | "A" | "E" | "G" | "P";
// Serviço do catálogo → papel na cadeia; o resto fica fora dela.
const PAPEL: Record<string, Papel> = Object.fromEntries(
  ([[1, "C"], [0, "C"], [7, "A"], [6, "A"], [16, "E"], [9, "G"], [8, "G"], [19, "P"]] as const).map(([s, p]) => [SERVICOS[s], p]),
);
const NOME: Record<Papel, string> = { C: "Concretagem", A: "Alvenaria", E: "Elétrica de paredes", G: "Graute", P: "Pré-laje c/ armadura negativa" };

const POR_PAPEL = new Map<string, LocalRonda>();
for (const c of CELULAS) if (PAPEL[c.servico]) POR_PAPEL.set(`${c.bloco}|${PAVIMENTOS.indexOf(c.pavimento)}|${PAPEL[c.servico]}`, c);

/** De quem a célula depende: Concretagem → Alvenaria → Elétrica → Graute → Pré-laje de cima → Concretagem. */
export function antecessor(l: LocalRonda): LocalRonda | null {
  const papel = PAPEL[l.servico];
  const p = PAVIMENTOS.indexOf(l.pavimento);
  const em = (pav: number, x: Papel) => POR_PAPEL.get(`${l.bloco}|${pav}|${x}`) ?? null;
  if (papel === "A") return em(p === 1 ? 0 : p, "C"); // o radier libera a alvenaria do térreo
  if (papel === "E") return em(p, "A");
  if (papel === "G") return em(p, "E");
  if (papel === "P") return em(p - 1, "G");
  if (papel === "C" && p >= 2) return em(p, "P");
  return null;
}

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
  if (!PAPEL[l.servico]) return { k: "", t: "" };
  const q = antecessor(l);
  if (!q || pronta(ler(idx, q))) return { k: "lib", t: "Liberado" };
  return { k: "bq", t: `Bloqueado: aguarda ${NOME[PAPEL[q.servico]]} (${q.pavimento})` };
}
