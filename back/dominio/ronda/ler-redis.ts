// Backup do Redis do site antigo → células da Ronda nova (specs/009 R11, plan.md "Formato do Redis").
// Pura e sem imports de valor: o roteiro back/scripts/migrar-ronda.mjs roda este arquivo no Node.
import type { CelulaAntiga } from "./catalogoAntigo";
import type { CelulaRonda, Estado, LocalRonda } from "@/compartilhado/obra/tipos";

// "210" (antigo) ou "2202|19999" (novo: obra, FVS, fiscalização, não conformes | dia desde 1970).
const VALOR = /^([0-2])([0-2])([0-2])(\d)?(?:\|(\d+))?$/;

// De qual serviço antigo cada serviço novo herda o estado (revisão de 11/12/2026). Radier e Laje herdam a
// concretagem; os outros serviços antigos juntados neles são descartados. Serviço novo (Gás, Shaft…) começa zerado.
const ORIGEM: Record<string, (pavimento: string) => string> = {
  Radier: () => "Concretagem de radier",
  Laje: () => "Concretagem de pre laje 2° pavto tipo a/d e pavimento tipo a",
  Alvenaria: (p) => (p === "Térreo" ? "Execução de alvenaria - 15cm térreo" : "Execução de alvenaria - 15cm pavto tipo"),
  "Elétrica na alvenaria": () => "Instalações elétricas - tubulações de paredes (apartamentos)",
  "Chumbamento de caixas e quadros": () => "Instalações elétricas - chumbamento de caixas de passagem e quadros",
  Graute: (p) => (p === "Térreo" ? "Execução de grauteamento da alvenaria - 15cm térreo" : "Execução de grauteamento da alvenaria - 15cm pavto tipo"),
};

/** Lê o backup no catálogo antigo (com o FVS padrão dele) e converte para o catálogo novo. */
export function lerBackup(backup: Record<string, unknown>, antigas: CelulaAntiga[], novas: LocalRonda[]) {
  const porChave = new Map(antigas.map((c) => [`Bloco ${c.bloco}|${c.pavimento}|${c.servico}`, c]));
  const desconhecidas: string[] = [];
  const lidas = new Map<string, string>();
  for (const [k, v] of Object.entries(backup)) {
    if (!porChave.has(k)) desconhecidas.push(k);
    else if (v === "" || v === null || v === undefined) continue; // vazio vale o padrão, como no site antigo
    else if (!VALOR.test(String(v))) desconhecidas.push(`${k} = ${v}`);
    else lidas.set(k, String(v));
  }
  const celula = (l: LocalRonda, antiga?: CelulaAntiga): CelulaRonda => {
    const m = antiga && lidas.get(`Bloco ${antiga.bloco}|${antiga.pavimento}|${antiga.servico}`)?.match(VALOR);
    if (!m) return { ...l, obra: 0, fvs: antiga?.fvsPadrao ?? 0, fiscalizacao: 0, naoConformes: 0, mudouEm: null };
    const dia = m[5] ? Number(m[5]) : 0;
    return {
      ...l,
      obra: Number(m[1]) as Estado,
      fvs: Number(m[2]) as Estado,
      fiscalizacao: Number(m[3]) as Estado,
      naoConformes: Number(m[4] ?? 0),
      mudouEm: dia ? new Date(dia * 864e5 + 15 * 3600e3).toISOString() : null, // meio-dia em São Paulo
    };
  };
  const celulas = novas.map((l) => {
    const origem = ORIGEM[l.servico]?.(l.pavimento);
    return celula(l, origem ? porChave.get(`Bloco ${l.bloco}|${l.pavimento}|${origem}`) : undefined);
  });
  return { celulas, lidas: lidas.size, padroes: antigas.length - lidas.size, desconhecidas };
}
