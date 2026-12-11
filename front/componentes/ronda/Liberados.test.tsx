// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { CELULAS } from "@/compartilhado/obra/catalogo";
import type { CelulaRonda } from "@/compartilhado/obra/tipos";
import { vistas } from "@/front/lib/ronda/ronda";
import Liberados from "./Liberados";

const zeradas = (): CelulaRonda[] => CELULAS.map(({ fvsPadrao, ...l }) => ({ ...l, obra: 0, fvs: 0, fiscalizacao: 0, naoConformes: 0, mudouEm: null }));
const titulos = () => screen.getAllByRole("heading").map((h) => h.textContent!.replace(/\s+/g, " ").trim());
afterEach(cleanup);

describe("<Liberados/> (R4)", () => {
  it("C8: sem marcação, só a concretagem do radier, nos 24 blocos", () => {
    render(<Liberados vistas={vistas(zeradas(), 20000)} aoTocar={() => {}} />);
    expect(titulos()).toEqual(["Concretagem de radier 24"]);
    expect(screen.getAllByRole("listitem")).toHaveLength(24);
  });

  it("C2: radier concluído no bloco 1 libera a alvenaria do térreo dele", () => {
    const cs = zeradas().map((c) => (c.bloco === 1 && c.servico === "Concretagem de radier" ? { ...c, obra: 2 as const, fvs: 1 as const, fiscalizacao: 1 as const } : c));
    render(<Liberados vistas={vistas(cs, 20000)} aoTocar={() => {}} />);
    expect(titulos()).toEqual(["Concretagem de radier 23", "Execução de alvenaria - 15cm térreo 1"]);
    expect(screen.getByRole("listitem", { name: "Bloco 1 · Térreo" })).toBeTruthy();
  });

  it("nada liberado: avisa", () => {
    render(<Liberados vistas={[]} aoTocar={() => {}} />);
    expect(screen.getByText("Nada liberado agora.")).toBeTruthy();
  });
});
