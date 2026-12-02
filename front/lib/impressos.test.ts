// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { pacoteVisao } from "@/front/testes/visao";
import { jaImpresso, lerImpressos, marcarImpressos, noPeriodo } from "./impressos";

afterEach(() => localStorage.clear());

describe("impressos", () => {
  it("marca, lembra e volta a não impresso quando entra NC nova", () => {
    const m = marcarImpressos(["100001"], "2026-11-20T12:00:00Z");
    expect(lerImpressos()).toEqual(m);
    expect(jaImpresso(pacoteVisao({ recenteEm: "2026-11-19T12:00:00Z" }), m)).toBe(true);
    expect(jaImpresso(pacoteVisao({ recenteEm: "2026-11-21T12:00:00Z" }), m)).toBe(false);
    expect(jaImpresso(pacoteVisao({ codigo: "100002" }), m)).toBe(false);
  });

  it("filtra pelo dia da NC mais nova", () => {
    const p = pacoteVisao({ recenteEm: "2026-11-20T15:00:00Z" });
    expect(noPeriodo(p, "", "")).toBe(true);
    expect(noPeriodo(p, "2026-11-20", "2026-11-20")).toBe(true);
    expect(noPeriodo(p, "2026-11-21", "")).toBe(false);
    expect(noPeriodo(p, "", "2026-11-19")).toBe(false);
    expect(noPeriodo(pacoteVisao({ recenteEm: null }), "2026-11-01", "")).toBe(false);
  });
});
