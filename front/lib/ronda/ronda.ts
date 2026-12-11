// Ronda na tela (specs/009): nomes, filtros, grupos e a mudança otimista. Puro; quem chama passa o "hoje".
import { indexar, situacao } from "@/compartilhado/obra/cadeia";
import { SERVICOS, chave } from "@/compartilhado/obra/catalogo";
import type { PacoteVisao } from "@/compartilhado/dominio/tipos";
import type { CampoRonda, CelulaRonda, Estado, Situacao } from "@/compartilhado/obra/tipos";

export const NOME_CAMPO: Record<CampoRonda, string> = { obra: "Obra", fvs: "FVS", fiscalizacao: "Fiscalização" };
const NOME_OBRA = ["Não iniciado", "Em andamento", "Pronto"];
const NOME_QUALIDADE = ["Pendente", "OK", "Não conforme"];
export const nomeEstado = (campo: CampoRonda, v: Estado) => (campo === "obra" ? NOME_OBRA : NOME_QUALIDADE)[v];
export const proximo = (v: Estado) => ((v + 1) % 3) as Estado;

/** Célula com a situação calculada. */
export interface Vista {
  c: CelulaRonda;
  s: Situacao;
  pacotes: { codigo: string; ncs: number }[]; // em Aberto ou Corrigido, da planilha (specs/010 R4); não muda `s`
}
export const vistas = (celulas: CelulaRonda[], hoje: number, pacotes: PacoteVisao[] = []): Vista[] => {
  const idx = indexar(celulas);
  const comNc = new Map<string, Vista["pacotes"]>();
  for (const p of pacotes)
    if (p.celula && p.coluna !== "concluido" && !p.arquivadoEm && p.ncs.length)
      comNc.set(chave(p.celula), [...(comNc.get(chave(p.celula)) ?? []), { codigo: p.codigo, ncs: p.ncs.length }]);
  return celulas.map((c) => ({ c, s: situacao(c, idx, hoje), pacotes: comNc.get(chave(c)) ?? [] }));
};

export type Filtro = "todos" | "liberados" | "aq" | "af" | "nc" | "divergencia" | "nao-iniciado" | "andamento" | "pronto";
export const FILTROS: [Filtro, string, (v: Vista) => boolean][] = [
  ["todos", "Todos", () => true],
  ["liberados", "Liberados", (v) => v.s.k === "lib"],
  ["aq", "Aguardando qualidade", (v) => v.s.k === "aq"],
  ["af", "Aguardando fiscalização", (v) => v.s.k === "af"],
  ["nc", "Não conforme", (v) => v.s.k === "nc"],
  // FVS e Fiscalização OK, mas a planilha ainda tem NC aberta (specs/010 R5)
  ["divergencia", "Divergência", (v) => v.c.fvs === 1 && v.c.fiscalizacao === 1 && v.pacotes.length > 0],
  ["nao-iniciado", "Não iniciado", (v) => v.c.obra === 0],
  ["andamento", "Em andamento", (v) => v.c.obra === 1],
  ["pronto", "Pronto", (v) => v.c.obra === 2],
];


/** Grupos por bloco (1 a 24) ou por serviço (na ordem do catálogo, que é a da obra), qualquer que seja o filtro. */
export function agrupar(vs: Vista[], por: "bloco" | "servico"): [string, Vista[]][] {
  const grupos = new Map<string, Vista[]>();
  for (const v of vs) {
    const g = por === "bloco" ? `Bloco ${v.c.bloco}` : v.c.servico;
    grupos.set(g, [...(grupos.get(g) ?? []), v]);
  }
  const lista = [...grupos];
  return por === "bloco" ? lista : lista.sort(([a], [b]) => SERVICOS.indexOf(a) - SERVICOS.indexOf(b));
}

/** O que a tela mostra antes de o servidor responder; o servidor faz a mesma conta (R3). */
export const otimista = (c: CelulaRonda, campo: CampoRonda, valor: Estado): CelulaRonda => ({
  ...c,
  [campo]: valor,
  naoConformes: valor === 2 && campo !== "obra" ? Math.min(9, c.naoConformes + 1) : c.naoConformes,
});
