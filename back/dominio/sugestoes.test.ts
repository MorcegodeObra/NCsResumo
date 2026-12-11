import { describe, expect, it } from "vitest";
import { CELULAS } from "@/compartilhado/obra/catalogo";
import type { CelulaRonda } from "@/compartilhado/obra/tipos";
import { pacoteVisao } from "@/front/testes/visao";
import { sugerir } from "./sugestoes";

const zeradas = (): CelulaRonda[] => CELULAS.map((l) => ({ ...l, obra: 0, fvs: 0, fiscalizacao: 0, naoConformes: 0, mudouEm: null }));
const com = (cs: CelulaRonda[], b: number, pav: string, serv: string, x: Partial<CelulaRonda>) =>
  cs.map((c) => (c.bloco === b && c.pavimento === pav && c.servico === serv ? { ...c, ...x } : c));

describe("sugerir: NCs (specs/010 R6)", () => {
  it("L4: Aberto e Corrigido do mesmo bloco e pavimento viram uma sugestão, com o menor prazo; as menores primeiro", () => {
    const pacotes = [
      pacoteVisao({ codigo: "1", bloco: "Bloco 3", pavimento: "3º PAV.", tarefa: "Alvenaria", prazo: "2026-12-20" }),
      pacoteVisao({ codigo: "2", bloco: "Bloco 3", pavimento: "3º PAV.", tarefa: "Elétrica", prazo: "2026-12-15", coluna: "corrigido" }),
      pacoteVisao({ codigo: "3", bloco: "Bloco 1", pavimento: "TÉRREO", prazo: "2026-12-12" }),
      pacoteVisao({ codigo: "4", bloco: "Bloco 9", pavimento: "TÉRREO", prazo: null }),
    ];
    expect(sugerir(pacotes, [], []).ncs).toEqual([
      { texto: "Verificar NCs do Bloco 1 · TÉRREO (Alvenaria)", prazo: "2026-12-12", ligacao: { codigos: ["3"] } },
      { texto: "Verificar NCs do Bloco 3 · 3º PAV. (Alvenaria, Elétrica)", prazo: "2026-12-15", ligacao: { codigos: ["1", "2"] } },
      { texto: "Verificar NCs do Bloco 9 · TÉRREO (Alvenaria)", prazo: null, ligacao: { codigos: ["4"] } },
    ]);
  });

  it("fora: Concluído, arquivado, sem NC e o que já tem tarefa em aberto (R8); no máximo 10", () => {
    const pacotes = [
      pacoteVisao({ codigo: "1", coluna: "concluido" }),
      pacoteVisao({ codigo: "2", arquivadoEm: "2026-12-01T10:00:00Z" }),
      pacoteVisao({ codigo: "3", ncs: [] }),
      pacoteVisao({ codigo: "4", bloco: "Bloco 4" }),
      ...Array.from({ length: 12 }, (_, i) => pacoteVisao({ codigo: String(100 + i), bloco: `Bloco ${10 + i}` })),
    ];
    const r = sugerir(pacotes, [], [{ codigos: ["4"] }]).ncs;
    expect(r).toHaveLength(10);
    expect(r.flatMap((s) => s.ligacao.codigos)).not.toContain("4");
    expect(r.flatMap((s) => s.ligacao.codigos).filter((c) => Number(c) < 100)).toEqual([]);
  });
});

describe("sugerir: FVS (specs/010 R6)", () => {
  it("obra em andamento ou pronta com FVS pendente, das mais antigas; a Fiscalização não entra", () => {
    let cs = zeradas();
    cs = com(cs, 3, "3º pav.", "Alvenaria", { obra: 2, mudouEm: "2026-12-05T10:00:00Z" });
    cs = com(cs, 1, "Radier", "Radier", { obra: 1, mudouEm: "2026-12-01T10:00:00Z" });
    cs = com(cs, 2, "Térreo", "Alvenaria", { obra: 2, fvs: 1, mudouEm: "2026-11-01T10:00:00Z" }); // FVS OK: fica fora
    cs = com(cs, 4, "Térreo", "Alvenaria", { obra: 2, fvs: 2, mudouEm: "2026-11-01T10:00:00Z" }); // não conforme: fora
    expect(sugerir([], cs, []).fvs).toEqual([
      { texto: "FVS de Radier no Bloco 1, Radier", prazo: null, ligacao: { celula: { bloco: 1, pavimento: "Radier", servico: "Radier" } } },
      { texto: "FVS de Alvenaria no Bloco 3, 3º pav.", prazo: null, ligacao: { celula: { bloco: 3, pavimento: "3º pav.", servico: "Alvenaria" } } },
    ]);
  });

  it("R8: célula com tarefa em aberto não é sugerida de novo", () => {
    const cs = com(zeradas(), 3, "3º pav.", "Alvenaria", { obra: 2, mudouEm: "2026-12-05T10:00:00Z" });
    expect(sugerir([], cs, [{ celula: { bloco: 3, pavimento: "3º pav.", servico: "Alvenaria" } }]).fvs).toEqual([]);
  });
});
