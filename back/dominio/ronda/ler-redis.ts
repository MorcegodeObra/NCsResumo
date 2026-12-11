// Backup do Redis do site antigo → células da Ronda (specs/009 R11, plan.md "Formato do Redis").
// Pura e sem imports de valor: o roteiro back/scripts/migrar-ronda.mjs roda este arquivo no Node.
import type { CelulaCatalogo } from "@/compartilhado/obra/catalogo";
import type { CelulaRonda, Estado } from "@/compartilhado/obra/tipos";

// "210" (antigo) ou "2202|19999" (novo: obra, FVS, fiscalização, não conformes | dia desde 1970).
const VALOR = /^([0-2])([0-2])([0-2])(\d)?(?:\|(\d+))?$/;

export function lerBackup(backup: Record<string, unknown>, catalogo: CelulaCatalogo[]) {
  const porChave = new Map(catalogo.map((c) => [`Bloco ${c.bloco}|${c.pavimento}|${c.servico}`, c]));
  const desconhecidas: string[] = [];
  const lidas = new Map<string, string>();
  for (const [k, v] of Object.entries(backup)) {
    if (!porChave.has(k)) desconhecidas.push(k);
    else if (v === "" || v === null || v === undefined) continue; // vazio vale o padrão, como no site antigo
    else if (!VALOR.test(String(v))) desconhecidas.push(`${k} = ${v}`);
    else lidas.set(k, String(v));
  }
  let padroes = 0;
  const celulas: CelulaRonda[] = [...porChave].map(([k, { fvsPadrao, ...local }]) => {
    const m = lidas.get(k)?.match(VALOR);
    if (!m) {
      padroes++;
      return { ...local, obra: 0, fvs: fvsPadrao, fiscalizacao: 0, naoConformes: 0, mudouEm: null };
    }
    const dia = m[5] ? Number(m[5]) : 0;
    return {
      ...local,
      obra: Number(m[1]) as Estado,
      fvs: Number(m[2]) as Estado,
      fiscalizacao: Number(m[3]) as Estado,
      naoConformes: Number(m[4] ?? 0),
      mudouEm: dia ? new Date(dia * 864e5 + 15 * 3600e3).toISOString() : null, // meio-dia em São Paulo
    };
  });
  return { celulas, padroes, desconhecidas };
}
