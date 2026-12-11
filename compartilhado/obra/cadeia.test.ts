import { describe, expect, it } from "vitest";
import { CELULAS, chave } from "./catalogo";
import { diaSP, indexar, situacao } from "./cadeia";
import type { CelulaRonda, LocalRonda } from "./tipos";

const HOJE = diaSP("2026-12-10T12:00:00-03:00");
const zerada = (l: LocalRonda): CelulaRonda => ({ ...l, obra: 0, fvs: 0, fiscalizacao: 0, naoConformes: 0, mudouEm: null });
const PRONTA = { obra: 2, fvs: 1, fiscalizacao: 1 } as const;
type Mudanca = [pavimento: string, servico: string, Partial<CelulaRonda>];
const pronta = (pavimento: string, ...servicos: string[]): Mudanca[] => servicos.map((s) => [pavimento, s, PRONTA]);

/** Bloco 1, tudo não iniciado, com as mudanças pedidas. */
function ronda(mudancas: Mudanca[] = []) {
  const celulas = CELULAS.map(zerada);
  for (const [pavimento, servico, m] of mudancas) Object.assign(celulas.find((c) => chave(c) === `1|${pavimento}|${servico}`)!, m);
  const idx = indexar(celulas);
  return (pavimento: string, servico: string) => situacao({ bloco: 1, pavimento, servico }, idx, HOJE).t;
}

describe("cadeia de liberação (critérios C1 a C8, revisão de 11/12/2026)", () => {
  it("C1 e C2: o Radier libera a Alvenaria do térreo; a Alvenaria libera a Elétrica e o Chumbamento", () => {
    expect(ronda()("Térreo", "Alvenaria")).toBe("Bloqueado: aguarda Radier");
    const c2 = ronda(pronta("Radier", "Radier"));
    expect(c2("Térreo", "Alvenaria")).toBe("Liberado");
    expect(c2("Térreo", "Elétrica na alvenaria")).toBe("Bloqueado: aguarda Alvenaria (Térreo)");
    const c2b = ronda([...pronta("Radier", "Radier"), ...pronta("Térreo", "Alvenaria")]);
    expect(c2b("Térreo", "Elétrica na alvenaria")).toBe("Liberado");
    expect(c2b("Térreo", "Chumbamento de caixas e quadros")).toBe("Liberado");
  });

  it("C3 e C4: a Elétrica libera o Graute (o Chumbamento não segura); o Graute libera a Laje de cima", () => {
    const c3 = [...pronta("Radier", "Radier"), ...pronta("Térreo", "Alvenaria", "Elétrica na alvenaria")];
    expect(ronda(c3)("Térreo", "Graute")).toBe("Liberado");
    const c4 = ronda([...c3, ...pronta("Térreo", "Graute")]);
    expect(c4("2º pav.", "Laje")).toBe("Liberado");
    expect(c4("2º pav.", "Alvenaria")).toBe("Bloqueado: aguarda Laje (2º pav.)");
  });

  it("C5: a Laje de cima libera a Alvenaria dela, o Gás e o Hidrossanitário de baixo; o Reboco espera os seus", () => {
    const c5 = [...pronta("Radier", "Radier"), ...pronta("Térreo", "Alvenaria", "Elétrica na alvenaria", "Graute"), ...pronta("2º pav.", "Laje")];
    const r = ronda(c5);
    expect(r("2º pav.", "Alvenaria")).toBe("Liberado");
    expect(r("Térreo", "Gás")).toBe("Liberado");
    expect(r("Térreo", "Hidrossanitário")).toBe("Liberado");
    expect(r("Térreo", "Shaft")).toBe("Bloqueado: aguarda Hidrossanitário (Térreo)");
    expect(r("Térreo", "Reboco externo")).toBe("Bloqueado: aguarda Gás (Térreo)");
    expect(r("Térreo", "Reboco interno")).toBe("Bloqueado: aguarda Gás, Hidrossanitário e Shaft (Térreo)");
    const r2 = ronda([...c5, ...pronta("Térreo", "Gás", "Hidrossanitário")]);
    expect(r2("Térreo", "Shaft")).toBe("Liberado");
    expect(r2("Térreo", "Reboco externo")).toBe("Liberado");
    expect(r2("Térreo", "Reboco interno")).toBe("Bloqueado: aguarda Shaft (Térreo)");
    expect(ronda([...c5, ...pronta("Térreo", "Gás", "Hidrossanitário", "Shaft")])("Térreo", "Reboco interno")).toBe("Liberado");
    expect(ronda()("4º pav.", "Gás")).toBe("Bloqueado: aguarda Laje (Cobertura)");
  });

  it("C6 e C7: não conforme pela 2ª vez bloqueia o seguinte; FVS OK há 10 dias aguarda fiscalização", () => {
    const c6 = ronda([["2º pav.", "Alvenaria", { obra: 2, fvs: 2, naoConformes: 2 }]]);
    expect(c6("2º pav.", "Alvenaria")).toBe("NC qualidade (2ª vez)");
    expect(c6("2º pav.", "Elétrica na alvenaria")).toBe("Bloqueado: aguarda Alvenaria (2º pav.)");
    const c7 = ronda([["2º pav.", "Alvenaria", { obra: 2, fvs: 1, mudouEm: "2026-11-30T15:00:00Z" }]]);
    expect(c7("2º pav.", "Alvenaria")).toBe("Aguardando fiscalização · 10 d");
  });

  it("C8: sem nenhuma marcação, 24 células liberadas (o Radier de cada bloco)", () => {
    const idx = indexar(CELULAS.map(zerada));
    const lib = CELULAS.filter((c) => situacao(c, idx, HOJE).k === "lib");
    expect(lib).toHaveLength(24);
    expect(new Set(lib.map((c) => c.servico))).toEqual(new Set(["Radier"]));
  });
});
