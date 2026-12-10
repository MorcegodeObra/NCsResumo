// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { fetchAgenda, patches, tarefa } from "@/front/testes/agenda";
import Planejar from "./Planejar";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-11T16:00:00-03:00")); // sexta
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const SEGUNDA = [
  tarefa({ pagina: "a", titulo: "Treinamento", status: "Agendada", inicio: "2026-12-14T14:00:00-03:00", fim: "2026-12-14T15:00:00-03:00" }),
  tarefa({ pagina: "b", titulo: "Ficha", status: "A fazer", inicio: "2026-12-14T08:00:00-03:00", fim: "2026-12-14T08:30:00-03:00" }),
];
const PASSADAS = [
  tarefa({ pagina: "c", titulo: "Laje B4", status: "A fazer", inicio: "2026-12-08T09:00:00-03:00" }),
  tarefa({ pagina: "d", titulo: "Feita", status: "Concluída", inicio: "2026-12-09T09:00:00-03:00" }),
  tarefa({ pagina: "e", titulo: "Aprovada", status: "Com ressalvas", inicio: "2026-12-09T10:00:00-03:00" }),
  tarefa({ pagina: "f", titulo: "Hoje cedo", status: "Agendada", inicio: "2026-12-11T08:00:00-03:00" }),
];
const abrir = (aoMudar?: (c: any) => unknown) => {
  const noIntervalo = (de: string, ate: string) => PASSADAS.filter((t) => t.inicio!.slice(0, 10) >= de && t.inicio!.slice(0, 10) <= ate);
  const f = fetchAgenda((de, ate) => (de === "2026-12-14" ? SEGUNDA : noIntervalo(de, ate)), aoMudar);
  render(<Planejar versao={0} aoMudar={() => {}} />);
  return f;
};

describe("<Planejar/>", () => {
  it("R13: mostra o próximo dia útil, com as A fazer em destaque", async () => {
    const f = abrir();
    expect(await screen.findByRole("heading", { name: /segunda, 14\/12\/2026/i })).toBeTruthy();
    expect(f.mock.calls.map((c) => c[0])).toContain("/api/agenda?de=2026-12-14&ate=2026-12-14");
    const ficha = screen.getByRole("heading", { name: "Ficha" }).closest("li")!;
    expect(ficha.className).toMatch(/a-fazer/);
    expect(within(ficha).getByRole("button", { name: "Confirmar Ficha" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Confirmar Treinamento" })).toBeNull();
  });

  it("confirmar e cancelar", async () => {
    const f = abrir();
    fireEvent.click(await screen.findByRole("button", { name: "Confirmar Ficha" }));
    await vi.waitFor(() => expect(patches(f)).toEqual([["/api/agenda/b", { acao: "confirmar" }]]));
    fireEvent.click(screen.getByRole("button", { name: "Cancelar Treinamento" }));
    await vi.waitFor(() => expect(patches(f)[1]).toEqual(["/api/agenda/a", { acao: "cancelar" }]));
  });

  it("mover com conflito pergunta antes", async () => {
    const f = abrir((c) => (c.confirmarConflito ? { situacao: "movida", tarefa: tarefa({ pagina: "b", titulo: "Ficha", inicio: c.inicio }) } : { situacao: "conflito", proposta: {}, com: [SEGUNDA[0]] }));
    fireEvent.click(await screen.findByRole("button", { name: "Mover Ficha" }));
    fireEvent.change(screen.getByLabelText("Dia e hora"), { target: { value: "2026-12-14T14:00" } });
    fireEvent.change(screen.getByLabelText("Duração (min)"), { target: { value: "45" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    expect((await screen.findByRole("alert")).textContent).toMatch(/conflito.*Treinamento/i);
    fireEvent.click(screen.getByRole("button", { name: "Mover mesmo assim" }));
    await vi.waitFor(() => expect(patches(f)[1]).toEqual(["/api/agenda/b", { acao: "mover", inicio: "2026-12-14T14:00:00-03:00", duracao: 45, confirmarConflito: true }]));
  });

  it("R15: Ficou para trás lista só as não concluídas dos últimos 7 dias, com Reagendar", async () => {
    const f = abrir();
    const secao = (await screen.findByRole("heading", { name: /Ficou para trás/ })).closest("section")!;
    await within(secao).findByText("Laje B4");
    expect(within(secao).queryByText("Feita")).toBeNull();
    expect(within(secao).queryByText("Aprovada")).toBeNull();
    expect(within(secao).queryByText("Hoje cedo")).toBeNull();
    expect(f.mock.calls.map((c) => c[0])).toContain("/api/agenda?de=2026-12-04&ate=2026-12-10");
    expect(within(secao).getByRole("button", { name: "Reagendar Laje B4" })).toBeTruthy();
    expect(patches(f)).toEqual([]); // nada é reagendado sozinho
  });
});
