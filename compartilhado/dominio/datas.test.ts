import { expect, it } from "vitest";
import { aberta, dataBR, dataHoraBR } from "./datas";

it("dataBR: aaaa-mm-dd ou instante ISO → dd/mm/aaaa no fuso da obra", () => {
  expect(dataBR("2026-10-21")).toBe("21/10/2026");
  expect(dataBR("2026-11-20T13:00:00Z")).toBe("20/11/2026");
  expect(dataBR("2026-11-21T01:00:00Z")).toBe("20/11/2026"); // 22h em Brasília
  expect(dataBR(null)).toBe("");
});

it("dataHoraBR: instante ISO → dd/mm/aaaa hh:mm no fuso da obra", () => {
  expect(dataHoraBR("2026-11-20T13:05:00Z")).toBe("20/11/2026 10:05");
});

it("specs/010 R13, L9: aberta — data e dias desde a abertura", () => {
  expect(aberta("2026-11-02", "2026-12-11")).toBe("Aberta 02/11/2026 · 39 dias");
  expect(aberta("2026-12-10", "2026-12-11")).toBe("Aberta 10/12/2026 · 1 dia");
  expect(aberta("2026-12-11", "2026-12-11")).toBe("Aberta hoje");
  expect(aberta(null, "2026-12-11")).toBe("");
});
