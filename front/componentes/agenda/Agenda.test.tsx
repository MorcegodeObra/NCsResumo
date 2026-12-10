// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { SessaoTeste } from "@/front/testes/sessao";
import { fetchAgenda, tarefa } from "@/front/testes/agenda";
import Agenda from "./Agenda";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-10T10:30:00-03:00"));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("A11: a equipe só vê o aviso e nada é pedido ao servidor", () => {
  const f = fetchAgenda(() => []);
  render(<SessaoTeste papel="equipe"><Agenda /></SessaoTeste>);
  expect(screen.getByText("Só o dono vê esta página.")).toBeTruthy();
  expect(f).not.toHaveBeenCalled();
});

it("dono: lançar em cima, Hoje aberto e Planejar a um toque", async () => {
  fetchAgenda((de) => (de === "2026-12-10" ? [tarefa({ titulo: "Hoje" })] : de === "2026-12-11" ? [tarefa({ titulo: "Amanhã", inicio: "2026-12-11T09:00:00-03:00" })] : []));
  render(<SessaoTeste papel="dono"><Agenda /></SessaoTeste>);
  expect(screen.getByLabelText("O que precisa fazer?")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Hoje" }).getAttribute("aria-pressed")).toBe("true");
  expect(await screen.findByRole("heading", { name: "Hoje", level: 3 })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Planejar" }));
  expect(screen.getByRole("button", { name: "Planejar" }).getAttribute("aria-pressed")).toBe("true");
  expect(await screen.findByRole("heading", { name: "Amanhã" })).toBeTruthy();
});
