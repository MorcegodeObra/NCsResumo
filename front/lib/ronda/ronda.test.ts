import { describe, expect, it } from "vitest";
import { CELULAS } from "@/compartilhado/obra/catalogo";
import type { CelulaRonda } from "@/compartilhado/obra/tipos";
import { FILTROS, agrupar, nomeEstado, otimista, proximo, vistas } from "./ronda";

const zeradas = (): CelulaRonda[] => CELULAS.map((l) => ({ ...l, obra: 0, fvs: 0, fiscalizacao: 0, naoConformes: 0, mudouEm: null }));
const conta = (cs: CelulaRonda[]) => {
  const vs = vistas(cs, 20000);
  return Object.fromEntries(FILTROS.map(([f, , ok]) => [f, vs.filter(ok).length]));
};

describe("ronda na tela", () => {
  it("totais dos filtros (R5); C8: sem marcação, 24 liberados", () => {
    expect(conta(zeradas())).toEqual({ todos: 1272, liberados: 24, aq: 0, af: 0, nc: 0, divergencia: 0, "nao-iniciado": 1272, andamento: 0, pronto: 0 });
    const cs = zeradas();
    cs[0] = { ...cs[0], obra: 2, fvs: 1, mudouEm: "2026-12-01T15:00:00.000Z" };
    cs[1] = { ...cs[1], obra: 1 };
    cs[2] = { ...cs[2], obra: 2, fvs: 2, naoConformes: 1 };
    expect(conta(cs)).toMatchObject({ af: 1, nc: 1, andamento: 1, pronto: 2, "nao-iniciado": 1269 });
  });

  it("tocar passa ao próximo estado; entrar em não conforme soma 1, até 9 (R3)", () => {
    expect([proximo(0), proximo(1), proximo(2)]).toEqual([1, 2, 0]);
    const c = zeradas()[0];
    expect(otimista(c, "fvs", 2).naoConformes).toBe(1);
    expect(otimista({ ...c, naoConformes: 9 }, "fiscalizacao", 2).naoConformes).toBe(9);
    expect(otimista(c, "obra", 2)).toMatchObject({ obra: 2, naoConformes: 0 });
    expect([nomeEstado("obra", 1), nomeEstado("fvs", 2)]).toEqual(["Em andamento", "Não conforme"]);
  });

  it("agrupa por bloco ou por serviço, na ordem em que aparecem no catálogo", () => {
    const vs = vistas(zeradas(), 20000);
    const porBloco = agrupar(vs, "bloco");
    expect(porBloco.map(([t]) => t).slice(0, 2)).toEqual(["Bloco 1", "Bloco 2"]);
    expect(porBloco).toHaveLength(24);
    const porServico = agrupar(vs, "servico");
    expect(porServico).toHaveLength(13);
    const [nome, celulas] = porServico[0];
    expect(porServico.map(([s]) => s).slice(0, 3)).toEqual(["Radier", "Laje", "Alvenaria"]); // na ordem do catálogo
    expect(nome).toBe("Radier");
    expect(celulas.slice(0, 2).map((v) => `${v.c.bloco} ${v.c.pavimento}`)).toEqual(["1 Radier", "2 Radier"]);
  });
});
