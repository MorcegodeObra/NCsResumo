import { expect, it } from "vitest";
import { doCampo, duracaoTexto, hojeSP, hora, paraCampo, proximoDiaUtil, quando, somarDias, turno } from "./agenda";

it("dias no fuso da obra", () => {
  expect(hojeSP(Date.parse("2026-12-11T01:00:00Z"))).toBe("2026-12-10"); // 22h de quinta
  expect(somarDias("2026-12-10", -7)).toBe("2026-12-03");
  expect(proximoDiaUtil("2026-12-10")).toBe("2026-12-11");
  expect(proximoDiaUtil("2026-12-11")).toBe("2026-12-14");
});

it("horário para ler e para o campo", () => {
  expect(hora("2026-12-10T18:15:00Z")).toBe("15:15");
  expect(hora("2026-12-10")).toBe("dia todo");
  expect(quando({ inicio: "2026-12-10T15:15:00-03:00", fim: "2026-12-10T15:45:00-03:00" })).toBe("10/12/2026, 15:15–15:45");
  expect(quando({ inicio: "2026-12-10T15:15:00-03:00", fim: null })).toBe("10/12/2026, 15:15");
  expect(quando({ inicio: null, fim: null })).toBe("sem data");
  expect(paraCampo("2026-12-10T18:15:00Z")).toBe("2026-12-10T15:15");
  expect(doCampo("2026-12-10T15:15")).toBe("2026-12-10T15:15:00-03:00");
});

it("turno pelo relógio da obra, e duração para ler", () => {
  expect(turno({ inicio: "2026-12-10T11:59:00-03:00" })).toBe("manha");
  expect(turno({ inicio: "2026-12-10T15:00:00Z" })).toBe("tarde"); // 12h na obra
  expect(turno({ inicio: "2026-12-10" })).toBe("dia");
  expect(turno({ inicio: null })).toBe("dia");
  expect([30, 60, 90].map(duracaoTexto)).toEqual(["30 min", "1 h", "1 h 30 min"]);
});
