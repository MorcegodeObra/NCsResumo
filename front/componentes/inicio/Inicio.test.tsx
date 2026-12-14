// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ContextoPapel } from "../Moldura";
import Inicio from "./Inicio";

const resposta = (corpo: unknown) => new Response(JSON.stringify(corpo), { status: 200 });
const semanas = Array.from({ length: 12 }, (_, i) => ({ inicio: `2026-10-${String(i + 1).padStart(2, "0")}`, abertas: i, concluidas: i % 3 }));
const BASE = { cartoes: { abertas: 14, urgentes: 3, concluidasSemana: 5 }, semanas, antigas: [{ codigo: "100001", local: "Alvenaria · Bloco 1 · Térreo", dias: 38 }] };
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
const abrir = (corpo: unknown, papel: "equipe" | "dono") => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(resposta(corpo)));
  render(<ContextoPapel value={papel}><Inicio /></ContextoPapel>);
};

describe("<Inicio/> (specs/011)", () => {
  it("equipe: 3 cartões com link, gráfico com tabela e as mais antigas; sem Ronda nem agenda (I2)", async () => {
    abrir(BASE, "equipe");
    await screen.findByText("Pacotes abertos");
    expect(screen.getAllByRole("link").filter((a) => a.className.includes("cartao-resumo")).map((a) => [a.textContent, a.getAttribute("href")])).toEqual([
      ["14Pacotes abertosAberto e Corrigido", "/cards"], ["3Urgentespacotes urgentes", "/cards"], ["5Concluídos na semanadesde segunda", "/kanban"],
    ]);
    expect(screen.getByRole("img", { name: /pacotes abertos e concluídos por semana/ })).toBeTruthy();
    expect(screen.getByRole("table", { name: "Pacotes por semana" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "100001" }).getAttribute("href")).toBe("/cards/100001");
    expect(screen.queryByText("Ronda por pavimento")).toBeNull();
    expect(screen.queryByText("Tarefas de hoje")).toBeNull();
  });

  it("passar por uma semana mostra os números dela (R21)", async () => {
    abrir(BASE, "equipe");
    const alvo = await screen.findByLabelText("Semana de 03/10/2026: 2 abertos, 2 concluídos");
    fireEvent.focus(alvo);
    expect(screen.getByText(/Semana de 03\/10\/2026/).textContent).toBe("Semana de 03/10/2026: 2 abertos · 2 concluídos");
  });

  it("dono: Ronda por pavimento e tarefas de hoje; sem agenda, avisa (R20, R22)", async () => {
    abrir({ ...BASE, cartoes: { ...BASE.cartoes, tarefasHoje: { total: 4, pendentes: 1 } }, pavimentos: [{ pavimento: "Radier", concluidas: 12, total: 48 }] }, "dono");
    expect(await screen.findByText("Ronda por pavimento")).toBeTruthy();
    expect(screen.getByText("25%")).toBeTruthy();
    expect(screen.getByText("1 pendentes")).toBeTruthy();
    cleanup();
    abrir({ ...BASE, pavimentos: [] }, "dono");
    expect(await screen.findByText("Agenda indisponível")).toBeTruthy();
  });

  it("sem dados nas semanas: avisa em vez do gráfico vazio (R25)", async () => {
    abrir({ ...BASE, semanas: semanas.map((s) => ({ ...s, abertas: 0, concluidas: 0 })), antigas: [] }, "equipe");
    expect(await screen.findByText("Sem dados no período.")).toBeTruthy();
    expect(screen.getByText("Nenhum card aberto.")).toBeTruthy();
  });
});
