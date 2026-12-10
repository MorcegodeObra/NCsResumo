import { describe, expect, it } from "vitest";
import { BASES, lerPagina, propriedadesDe } from "./propriedades";
import { paginaFicticia } from "@/back/testes/notion";

describe("propriedades do Notion", () => {
  it("lê uma fiscalização", () => {
    const p = paginaFicticia({ base: "fiscalizacoes", titulo: "Chumbamento B2 2°", inicio: "2026-12-10T15:15:00.000-03:00", fim: "2026-12-10T16:15:00.000-03:00", status: "A fazer", duracao: 60 });
    expect(lerPagina(p)).toMatchObject({
      base: "fiscalizacoes",
      titulo: "Chumbamento B2 2°",
      status: "A fazer",
      inicio: "2026-12-10T15:15:00.000-03:00",
      fim: "2026-12-10T16:15:00.000-03:00",
      duracao: 60,
      tempoReal: null,
      observacoes: "",
      url: expect.stringContaining("notion"),
    });
  });

  it("status vazio vira Agendada; data só com dia fica como está", () => {
    const p = paginaFicticia({ base: "administrativas", titulo: "Reunião", inicio: "2026-12-10", status: null });
    expect(lerPagina(p)).toMatchObject({ status: "Agendada", inicio: "2026-12-10", fim: null });
  });

  it("página de outra base: null", () => {
    const p = paginaFicticia({ base: "administrativas", titulo: "x" });
    p.parent.data_source_id = "outra";
    expect(lerPagina(p)).toBeNull();
  });

  it("campo ausente: 503 com o nome do campo", () => {
    const p = paginaFicticia({ base: "fiscalizacoes", titulo: "x" });
    delete p.properties["Realizado em"];
    expect(() => lerPagina(p)).toThrow(/Realizado em/);
  });

  it("monta as propriedades: data, duração, status, resultado e observações", () => {
    expect(propriedadesDe("fiscalizacoes", { titulo: "T", inicio: "a", fim: "b", duracao: 30, status: "A fazer", resultado: "Aprovado", tempoReal: 25, observacoes: "obs" })).toEqual({
      Fiscalização: { title: [{ text: { content: "T" } }] },
      "Realizado em": { date: { start: "a", end: "b" } },
      "Duração estimada (min)": { number: 30 },
      Status: { select: { name: "A fazer" } },
      Resultado: { select: { name: "Aprovado" } },
      "Tempo real (min)": { number: 25 },
      Observações: { rich_text: [{ text: { content: "obs" } }] },
    });
    expect(propriedadesDe("administrativas", { inicio: null })).toEqual({ Agendamento: { date: null } });
    expect(BASES.administrativas.id).toBe("ff99e637-667f-4ab3-a39e-7d0160905cd7");
  });
});
