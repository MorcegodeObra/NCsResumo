import { expect, it } from "vitest";
import { CELULAS, PAVIMENTOS, SERVICOS, chave } from "./catalogo";

const pavimentosDe = (s: string) => [...new Set(CELULAS.filter((c) => c.servico === s).map((c) => c.pavimento))];

it("catálogo da Ronda (revisão de 11/12/2026): 11 serviços, 42 células por bloco, 1.008 no total", () => {
  expect(PAVIMENTOS).toEqual(["Radier", "Térreo", "2º pav.", "3º pav.", "4º pav.", "Cobertura"]);
  expect(SERVICOS).toEqual(["Radier", "Laje", "Alvenaria", "Elétrica na alvenaria", "Chumbamento de caixas e quadros", "Graute", "Gás", "Hidrossanitário", "Shaft", "Reboco interno", "Reboco externo"]);
  const tipo = ["2º pav.", "3º pav.", "4º pav.", "Cobertura"];
  const ateO4 = ["Térreo", "2º pav.", "3º pav.", "4º pav."];
  expect(pavimentosDe("Radier")).toEqual(["Radier"]);
  expect(pavimentosDe("Laje")).toEqual(tipo);
  for (const s of ["Alvenaria", "Elétrica na alvenaria", "Graute"]) expect(pavimentosDe(s)).toEqual(["Térreo", ...tipo]);
  expect(pavimentosDe("Chumbamento de caixas e quadros")).toEqual(["Térreo", "2º pav."]);
  for (const s of ["Gás", "Hidrossanitário", "Shaft", "Reboco interno", "Reboco externo"]) expect(pavimentosDe(s)).toEqual(ateO4);
  expect(CELULAS).toHaveLength(1008);
  expect(CELULAS.filter((c) => c.bloco === 1)).toHaveLength(42);
  expect(new Set(CELULAS.map(chave)).size).toBe(1008);
  expect(CELULAS[0]).toEqual({ bloco: 1, pavimento: "Radier", servico: "Radier" });
});
