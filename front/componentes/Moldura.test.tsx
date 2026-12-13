// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import Moldura, { usePapel } from "./Moldura";
import { http } from "@/front/lib/api";

const resposta = (status: number, corpo: unknown) => new Response(JSON.stringify(corpo), { status });
const Conteudo = () => <p>conteúdo do {usePapel()}</p>;
const abrir = () => render(<Moldura><Conteudo /></Moldura>);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe("<Moldura/>", () => {
  it("sem sessão: só o login, sem menu", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(resposta(401, { erro: "x" })));
    abrir();
    expect(await screen.findByLabelText("Senha")).toBeTruthy();
    expect(screen.queryByRole("navigation")).toBeNull();
    expect(screen.queryByText(/conteúdo/)).toBeNull();
  });

  it("com sessão: menu, nome, papel e o conteúdo da página", async () => {
    localStorage.setItem("nc-nome", "Ana");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(resposta(200, { nome: "Ana", papel: "dono" })));
    abrir();
    expect(await screen.findByText("conteúdo do dono")).toBeTruthy();
    expect(screen.getAllByRole("link").map((a) => [a.textContent, a.getAttribute("href")])).toEqual([["Kanban", "/"], ["Cards", "/cards"], ["Agenda", "/agenda"], ["Ronda", "/ronda"], ["Pessoas", "/pessoas"]]);
    expect(screen.getByRole("button", { name: /Ana · Dono/ })).toBeTruthy();
    expect(screen.getAllByRole("heading", { name: "App Obra" })).toHaveLength(1);
  });

  it("R19/R21 e 009: Kanban, Cards, Agenda e Ronda; com o Sair são 5, cabe na barra, sem Mais", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(resposta(200, { nome: "Ana", papel: "dono" })));
    abrir();
    await screen.findByText("conteúdo do dono");
    const nav = screen.getByRole("navigation");
    expect([...nav.querySelectorAll("a, button")].map((el) => el.textContent)).toEqual(["Kanban", "Cards", "Agenda", "Ronda", "Pessoas", "Sair"]);
    expect(screen.queryByRole("button", { name: "Mais" })).toBeNull();
  });

  it("depois de entrar, mostra o conteúdo sem recarregar", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(resposta(401, { erro: "x" })).mockResolvedValueOnce(resposta(200, { nome: "Ana", papel: "equipe" })));
    abrir();
    fireEvent.change(await screen.findByLabelText("E-mail"), { target: { value: "ana@exemplo.test" } });
    fireEvent.change(screen.getByLabelText("Senha"), { target: { value: "senha-da-ana" } });
    fireEvent.click(screen.getByRole("button", { name: "Entrar" }));
    expect(await screen.findByText("conteúdo do equipe")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Ana · Equipe/ })).toBeTruthy();
  });

  it("Sair apaga a sessão e o nome e volta para o login", async () => {
    localStorage.setItem("nc-nome", "Ana");
    const f = vi.fn().mockResolvedValueOnce(resposta(200, { nome: "Ana", papel: "equipe" })).mockResolvedValueOnce(resposta(200, { ok: true }));
    vi.stubGlobal("fetch", f);
    abrir();
    fireEvent.click(await screen.findByRole("button", { name: "Sair" }));
    expect(await screen.findByLabelText("Senha")).toBeTruthy();
    expect(f.mock.calls[1][0]).toBe("/api/sessao");
    expect(f.mock.calls[1][1].method).toBe("DELETE");
    expect(localStorage.getItem("nc-nome")).toBeNull();
  });

  it("se sair falhar, avisa e continua na página", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(resposta(200, { nome: "Ana", papel: "equipe" })).mockRejectedValue(new Error("rede")));
    abrir();
    fireEvent.click(await screen.findByRole("button", { name: "Sair" }));
    expect((await screen.findByRole("alert")).textContent).toMatch(/sair/);
    expect(screen.getByText("conteúdo do equipe")).toBeTruthy();
  });

  it("um 401 em qualquer chamada posterior volta para o login", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(resposta(200, { nome: "Ana", papel: "equipe" })).mockResolvedValue(resposta(401, { erro: "x" })));
    abrir();
    await screen.findByText(/conteúdo/);
    await act(() => http.chamar("/api/pacotes").catch(() => {}));
    expect(await screen.findByLabelText("Senha")).toBeTruthy();
  });

  it("menu: a equipe não vê a Agenda nem a Ronda; recolher fica salvo", async () => {
    vi.stubGlobal("fetch", vi.fn().mockImplementation(async () => resposta(200, { nome: "Ana", papel: "equipe" })));
    abrir();
    await screen.findByText("conteúdo do equipe");
    expect(screen.getAllByRole("link").map((a) => a.textContent)).toEqual(["Kanban", "Cards"]);
    const botao = screen.getByRole("button", { name: "Recolher o menu" });
    expect(botao.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(botao);
    expect(screen.getByRole("button", { name: "Abrir o menu" }).getAttribute("aria-expanded")).toBe("false");
    expect(localStorage.getItem("nc-menu-recolhido")).toBe("1");
    cleanup();
    abrir();
    expect(await screen.findByRole("button", { name: "Abrir o menu" })).toBeTruthy();
  });
});
