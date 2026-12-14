import { describe, expect, it } from "vitest";
import type { NCVisao } from "@/compartilhado/dominio/tipos";
import { pacoteVisao } from "@/front/testes/visao";
import { CELULAS } from "@/compartilhado/obra/catalogo";
import { diaEmSP, resumoInicio, segunda } from "./inicio";

const nc = (id: string, situacao: NCVisao["situacao"] = "aberta"): NCVisao =>
  ({ id, item: "Item", tipo: "T", descricao: "D", sublocal: "S", prazo: null, situacao, marcadaPor: null, arquivadaEm: null });
const HOJE = "2026-12-10"; // quinta-feira

describe("datas do Início (horário de São Paulo)", () => {
  it("segunda-feira da semana", () => {
    expect(segunda("2026-12-10")).toBe("2026-12-07");
    expect(segunda("2026-12-07")).toBe("2026-12-07");
    expect(segunda("2026-12-13")).toBe("2026-12-07"); // domingo fecha a semana
  });
  it("dia de um instante UTC em São Paulo", () => {
    expect(diaEmSP("2026-12-10T02:59:00.000Z")).toBe("2026-12-09");
    expect(diaEmSP("2026-12-10T03:00:00.000Z")).toBe("2026-12-10");
  });
});

describe("resumoInicio (specs/011 R20 a R24)", () => {
  const pacotes = [
    pacoteVisao({ codigo: "1", ncs: [nc("a"), nc("b", "corrigida")], urgente: true, abertoEm: "2026-11-02", tarefa: "Alvenaria", bloco: "Bloco 1", pavimento: "Térreo" }),
    pacoteVisao({ codigo: "2", ncs: [nc("c")], abertoEm: "2026-12-01" }),
    pacoteVisao({ codigo: "3", ncs: [nc("d")], arquivadoEm: "2026-12-01T10:00:00.000Z", abertoEm: "2026-01-01" }),
    pacoteVisao({ codigo: "4", ncs: [], coluna: "concluido", abertoEm: "2025-01-01" }),
  ];

  it("cartões contam pacotes: abertos e urgentes sem arquivo nem concluído; concluídos de segunda até hoje", () => {
    const r = resumoInicio({ pacotes, abertas: [], pacotesConcluidos: [
      "2026-12-07T03:00:00.000Z", // segunda 00:00 em SP
      "2026-12-08T12:00:00.000Z",
      "2026-12-07T02:59:00.000Z", // ainda domingo em SP
    ] }, HOJE);
    expect(r.cartoes).toEqual({ abertas: 2, urgentes: 1, concluidasSemana: 2 });
  });

  it("12 semanas com zeros, da mais antiga para a atual; o gráfico conta pacotes, não NCs (I3, I4)", () => {
    const r = resumoInicio({ pacotes: [], abertas: ["2026-11-02", "2026-11-03", "2026-12-08"],
      pacotesConcluidos: ["2026-11-20T15:00:00.000Z"] }, HOJE);
    expect(r.semanas).toHaveLength(12);
    expect(r.semanas[0].inicio).toBe("2026-09-21");
    expect(r.semanas[11]).toEqual({ inicio: "2026-12-07", abertas: 1, concluidas: 0 });
    expect(r.semanas.find((s) => s.inicio === "2026-11-02")).toEqual({ inicio: "2026-11-02", abertas: 2, concluidas: 0 });
    expect(r.semanas.find((s) => s.inicio === "2026-11-16")).toEqual({ inicio: "2026-11-16", abertas: 0, concluidas: 1 });
    expect(r.semanas.filter((s) => s.abertas + s.concluidas === 0)).toHaveLength(9);
  });

  it("mais antigas: até 5 cards abertos, pela abertura, com os dias", () => {
    const r = resumoInicio({ pacotes, abertas: [], pacotesConcluidos: [] }, HOJE);
    expect(r.antigas).toEqual([
      { codigo: "1", local: "Alvenaria · Bloco 1 · Térreo", dias: 38 },
      { codigo: "2", local: "Alvenaria · Bloco 1 · 3º PAV.", dias: 9 },
    ]);
  });

  it("sem Ronda nem agenda (equipe): esses campos não vêm (R24)", () => {
    const r = resumoInicio({ pacotes, abertas: [], pacotesConcluidos: [] }, HOJE);
    expect(r).not.toHaveProperty("pavimentos");
    expect(r.cartoes).not.toHaveProperty("tarefasHoje");
  });

  it("dono: Ronda por pavimento (concluídos sobre o total) e tarefas de hoje", () => {
    const radier = CELULAS.filter((c) => c.pavimento === "Radier");
    const celulas = radier.slice(0, 3).map((l) => ({ ...l, obra: 2 as const, fvs: 1 as const, fiscalizacao: 1 as const, naoConformes: 0, mudouEm: null }));
    const r = resumoInicio({ pacotes: [], abertas: [], pacotesConcluidos: [], celulas, tarefasHoje: { total: 4, pendentes: 1 } }, HOJE);
    expect(r.cartoes.tarefasHoje).toEqual({ total: 4, pendentes: 1 });
    expect(r.pavimentos![0]).toEqual({ pavimento: "Radier", concluidas: 3, total: radier.length });
    expect(r.pavimentos!.map((p) => p.pavimento)).toEqual(["Radier", "Térreo", "2º pav.", "3º pav.", "4º pav.", "Cobertura"]);
  });
});
