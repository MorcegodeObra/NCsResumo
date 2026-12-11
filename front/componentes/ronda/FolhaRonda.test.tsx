// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { CELULAS } from "@/compartilhado/obra/catalogo";
import type { CelulaRonda } from "@/compartilhado/obra/tipos";
import { vistas } from "@/front/lib/ronda/ronda";
import FolhaRonda from "./FolhaRonda";

const HOJE = 20000; // dias desde 1970
const dia = (d: number) => new Date(d * 864e5 + 15 * 3600e3).toISOString();
const zeradas = (): CelulaRonda[] => CELULAS.map(({ fvsPadrao, ...l }) => ({ ...l, obra: 0, fvs: 0, fiscalizacao: 0, naoConformes: 0, mudouEm: null }));
const linhas = () => screen.getAllByRole("row").slice(1).map((r) => [...r.querySelectorAll("td")].map((td) => td.textContent));
afterEach(cleanup);

function comEspera() {
  const cs = zeradas();
  const alv = (b: number) => cs.findIndex((c) => c.bloco === b && c.servico === "Execução de alvenaria - 15cm térreo");
  cs[alv(1)] = { ...cs[alv(1)], obra: 2, mudouEm: dia(HOJE - 3) };
  cs[alv(2)] = { ...cs[alv(2)], obra: 2, mudouEm: dia(HOJE - 10) };
  cs[alv(3)] = { ...cs[alv(3)], obra: 2, fvs: 1, mudouEm: dia(HOJE - 1) };
  return vistas(cs, HOJE);
}

describe("<FolhaRonda/> (R6)", () => {
  it("aguardando qualidade: do mais antigo ao mais novo, com os dias", () => {
    render(<FolhaRonda folha="aq" vistas={comEspera()} />);
    expect(screen.getByRole("heading", { name: /Aguardando qualidade/ })).toBeTruthy();
    expect(linhas()).toEqual([
      ["2", "Térreo", "Execução de alvenaria - 15cm térreo", "10"],
      ["1", "Térreo", "Execução de alvenaria - 15cm térreo", "3"],
    ]);
  });

  it("aguardando fiscalização", () => {
    render(<FolhaRonda folha="af" vistas={comEspera()} />);
    expect(screen.getByRole("heading", { name: /Aguardando fiscalização/ })).toBeTruthy();
    expect(linhas()).toEqual([["3", "Térreo", "Execução de alvenaria - 15cm térreo", "1"]]);
  });

  it("disponíveis para executar: por serviço e bloco", () => {
    render(<FolhaRonda folha="disponiveis" vistas={comEspera()} />);
    expect(screen.getByRole("heading", { name: /Disponíveis para executar/ })).toBeTruthy();
    const ls = linhas();
    expect(ls).toHaveLength(24); // só os radiers: as alvenarias já saíram da obra
    expect(ls[0]).toEqual(["Concretagem de radier", "1", "Radier"]);
  });
});
