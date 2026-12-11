// Pacote da planilha → célula da Ronda (specs/010 R1, contracts/mapa-servicos.md). Sem correspondência segura, null.
import { semAcento } from "@/compartilhado/dominio/normalizar";
import { noCatalogo } from "./catalogo";
import type { LocalRonda } from "./tipos";

const simples = (s: string) => semAcento(s).toLowerCase().replace(/\s+/g, " ").trim();

// A primeira que bater; [serviço, teste]. A ordem importa (ver o contrato).
const REGRAS: [string | null, (t: string) => boolean][] = [
  [null, (t) => t.includes("obras especiais")],
  ["Graute", (t) => t.includes("graute")],
  ["Alvenaria", (t) => t.includes("execucao de alvenaria") || (t.includes("impermeabilizacao") && t.includes("polimerica"))],
  ["Radier", (t) => /radier|eletricas no piso|no piso terreo/.test(t)],
  ["Laje", (t) => /pre laje|tubulacao na laje|industrializacao de laje|escada/.test(t)],
  ["Elétrica na alvenaria", (t) => t.includes("tubulacoes de paredes")],
  ["Chumbamento de caixas e quadros", (t) => t.includes("chumbamento")],
  ["Gás", (t) => /\bgas\b/.test(t)],
  ["Hidrossanitário", (t) => /ramal|ramais|prumada/.test(t) && /esgoto|hidraul|agua|pluvial/.test(t)],
];

function pavimentoDa(local: string): string | null {
  const p = simples(local);
  if (p.startsWith("radier")) return "Radier";
  if (p.includes("terreo") || /\b1\s*[º°o]?\s*pav/.test(p)) return "Térreo";
  if (p.includes("cobertura")) return "Cobertura";
  const n = p.match(/\b([234])\s*[º°o]\s*pav/);
  return n ? `${n[1]}º pav.` : null;
}

export function celulaDoPacote(p: { tarefa: string; bloco: string; pavimento: string }): LocalRonda | null {
  const b = simples(p.bloco).match(/^bloco (\d+)$/);
  const regra = REGRAS.find(([, bate]) => bate(simples(p.tarefa)));
  if (!b || !regra?.[0]) return null;
  const servico = regra[0];
  const pavimento = servico === "Radier" ? "Radier" : pavimentoDa(p.pavimento);
  if (!pavimento) return null;
  const c = { bloco: Number(b[1]), pavimento, servico };
  return noCatalogo(c) ? c : null;
}
