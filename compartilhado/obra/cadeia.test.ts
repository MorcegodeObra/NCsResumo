import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import ref from "@/specs/009-ronda-no-app/referencia/catalogo.json";
import { CELULAS, chave } from "./catalogo";
import { diaSP, indexar, situacao } from "./cadeia";
import type { CelulaRonda, LocalRonda } from "./tipos";

const criarRonda = createRequire(import.meta.url)("../../specs/009-ronda-no-app/referencia/logica-cadeia.js");
const HOJE = diaSP("2026-12-10T12:00:00-03:00");
const S = {
  concRadier: "Concretagem de radier", alvT: "Execução de alvenaria - 15cm térreo", alvP: "Execução de alvenaria - 15cm pavto tipo",
  elet: "Instalações elétricas - tubulações de paredes (apartamentos)", grT: "Execução de grauteamento da alvenaria - 15cm térreo",
  preLaje: "Pré laje com armadura negativa", concP: "Concretagem de pre laje 2° pavto tipo a/d e pavimento tipo a",
};
const zerada = (l: LocalRonda): CelulaRonda => ({ ...l, obra: 0, fvs: 0, fiscalizacao: 0, naoConformes: 0, mudouEm: null });
const PRONTA = { obra: 2, fvs: 1, fiscalizacao: 1 } as const;

/** Bloco 1, tudo não iniciado, com as mudanças pedidas. */
function ronda(mudancas: [pavimento: string, servico: string, Partial<CelulaRonda>][] = []) {
  const celulas = CELULAS.map(zerada);
  for (const [pavimento, servico, m] of mudancas) Object.assign(celulas.find((c) => chave(c) === `1|${pavimento}|${servico}`)!, m);
  const idx = indexar(celulas);
  return (pavimento: string, servico: string) => situacao({ bloco: 1, pavimento, servico }, idx, HOJE).t;
}

describe("cadeia de liberação (critérios C1 a C8)", () => {
  it("C1 a C5: Concretagem → Alvenaria → Elétrica → Graute → Pré-laje de cima → Concretagem", () => {
    expect(ronda()("Térreo", S.alvT)).toBe("Bloqueado: aguarda Concretagem (Radier)");
    const c2 = ronda([["Radier", S.concRadier, PRONTA]]);
    expect(c2("Térreo", S.alvT)).toBe("Liberado");
    expect(c2("Térreo", S.elet)).toBe("Bloqueado: aguarda Alvenaria (Térreo)");
    const c3: [string, string, Partial<CelulaRonda>][] = [["Radier", S.concRadier, PRONTA], ["Térreo", S.alvT, PRONTA], ["Térreo", S.elet, PRONTA]];
    expect(ronda(c3)("Térreo", S.grT)).toBe("Liberado");
    const c4 = ronda([...c3, ["Térreo", S.grT, PRONTA]]);
    expect(c4("2º pav.", S.preLaje)).toBe("Liberado");
    expect(c4("2º pav.", S.concP)).toBe("Bloqueado: aguarda Pré-laje c/ armadura negativa (2º pav.)");
    const c5 = ronda([...c3, ["Térreo", S.grT, PRONTA], ["2º pav.", S.preLaje, PRONTA], ["2º pav.", S.concP, PRONTA]]);
    expect(c5("2º pav.", S.alvP)).toBe("Liberado");
  });

  it("C6 e C7: não conforme pela 2ª vez bloqueia o seguinte; FVS OK há 10 dias aguarda fiscalização", () => {
    const c6 = ronda([["2º pav.", S.alvP, { obra: 2, fvs: 2, naoConformes: 2 }]]);
    expect(c6("2º pav.", S.alvP)).toBe("NC qualidade (2ª vez)");
    expect(c6("2º pav.", S.elet)).toBe("Bloqueado: aguarda Alvenaria (2º pav.)");
    const c7 = ronda([["2º pav.", S.alvP, { obra: 2, fvs: 1, mudouEm: "2026-11-30T15:00:00Z" }]]);
    expect(c7("2º pav.", S.alvP)).toBe("Aguardando fiscalização · 10 d");
  });

  it("C8: sem nenhuma marcação, 24 células liberadas (a concretagem do radier de cada bloco)", () => {
    const idx = indexar(CELULAS.map(zerada));
    const lib = CELULAS.filter((c) => situacao(c, idx, HOJE).k === "lib");
    expect(lib).toHaveLength(24);
    expect(new Set(lib.map((c) => c.servico))).toEqual(new Set([S.concRadier]));
  });

  it("igual ao site antigo em 500 estados sorteados (semente fixa)", () => {
    let semente = 42;
    const sorteio = (n: number) => ((semente = (semente * 1103515245 + 12345) % 2 ** 31), semente % n);
    for (let rodada = 0; rodada < 500; rodada++) {
      const R = criarRonda(ref, () => HOJE);
      const celulas = CELULAS.map((c) => {
        const [o, f, z, nc] = [sorteio(3), sorteio(3), sorteio(3), sorteio(4)] as [0 | 1 | 2, 0 | 1 | 2, 0 | 1 | 2, number];
        const dia = sorteio(3) ? HOJE - sorteio(30) : 0;
        R.S[`Bloco ${c.bloco}|${c.pavimento}|${c.servico}`] = `${o}${f}${z}${nc}${dia ? `|${dia}` : ""}`;
        return { ...zerada(c), obra: o, fvs: f, fiscalizacao: z, naoConformes: nc, mudouEm: dia ? new Date((dia * 864e5) + 15 * 3600e3).toISOString() : null };
      });
      const idx = indexar(celulas);
      for (let n = 0; n < CELULAS.length; n += 7) expect(situacao(celulas[n], idx, HOJE)).toEqual(R.st(n));
    }
  });
});
