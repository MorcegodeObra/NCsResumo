import { expect, it } from "vitest";
import { CELULAS, PAVIMENTOS, SERVICOS, chave } from "./catalogo";

const pavimentosDe = (s: string) => [...new Set(CELULAS.filter((c) => c.servico === s).map((c) => c.pavimento))];

it("catálogo da Ronda (revisão de 11/12/2026): 13 serviços, 53 células por bloco, 1.272 no total", () => {
  expect(PAVIMENTOS).toEqual(["Radier", "Térreo", "2º pav.", "3º pav.", "4º pav.", "Cobertura"]);
  expect(SERVICOS).toEqual(["Radier", "Laje", "Alvenaria", "Elétrica na alvenaria", "Chumbamento de caixas e quadros", "Graute", "Gás", "Hidrossanitário", "Shaft", "Reboco interno", "Reboco externo", "Cerâmica", "Textura da fachada"]);
  const tipo = ["2º pav.", "3º pav.", "4º pav.", "Cobertura"];
  const ateO4 = ["Térreo", "2º pav.", "3º pav.", "4º pav."];
  expect(pavimentosDe("Radier")).toEqual(["Radier"]);
  expect(pavimentosDe("Laje")).toEqual(tipo);
  for (const s of ["Alvenaria", "Graute"]) expect(pavimentosDe(s)).toEqual(["Térreo", ...tipo]);
  for (const s of ["Reboco externo", "Textura da fachada"]) expect(pavimentosDe(s)).toEqual(["Térreo", ...tipo]);
  for (const s of ["Elétrica na alvenaria", "Chumbamento de caixas e quadros", "Gás", "Hidrossanitário", "Shaft", "Reboco interno", "Cerâmica"]) expect(pavimentosDe(s)).toEqual(ateO4);
  expect(CELULAS).toHaveLength(1272);
  expect(CELULAS.filter((c) => c.bloco === 1)).toHaveLength(53);
  expect(new Set(CELULAS.map(chave)).size).toBe(1272);
  expect(CELULAS[0]).toEqual({ bloco: 1, pavimento: "Radier", servico: "Radier" });
});
