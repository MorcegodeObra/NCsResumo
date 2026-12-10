import { describe, expect, it } from "vitest";
import { DIA, diaDaSemana, diaIso, deIso, inicioDoDia, minutoDoDia, paraIso } from "./fuso";

describe("fuso da obra (America/Sao_Paulo)", () => {
  it("ida e volta entre ISO e momento local", () => {
    const m = deIso("2026-12-10T15:15:00-03:00");
    expect(paraIso(m)).toBe("2026-12-10T15:15:00-03:00");
    expect(deIso("2026-12-10T18:15:00Z")).toBe(m);
    expect(deIso("2026-12-10T18:15:00.000+00:00")).toBe(m);
    expect(minutoDoDia(m)).toBe(15 * 60 + 15);
  });

  it("às 21h de Brasília o dia em UTC vira, mas o da obra não", () => {
    const m = deIso("2026-12-11T00:30:00Z"); // 21h30 de quinta
    expect(diaIso(m)).toBe("2026-12-10");
    expect(minutoDoDia(m)).toBe(21 * 60 + 30);
    expect(diaDaSemana(m)).toBe(4);
    expect(diaIso(m + 3 * 60)).toBe("2026-12-11");
  });

  it("dia aaaa-mm-dd → início do dia; dia da semana", () => {
    const d = inicioDoDia("2026-12-14");
    expect(paraIso(d)).toBe("2026-12-14T00:00:00-03:00");
    expect(diaDaSemana(d)).toBe(1); // segunda
    expect(diaDaSemana(d - DIA)).toBe(0); // domingo
  });
});
