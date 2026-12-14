// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import Moldura, { tituloDa, usePapel } from "./Moldura";
import { http } from "@/front/lib/api";

vi.mock("next/navigation", () => ({ usePathname: () => "/cards" }));

const resposta = (status: number, corpo: unknown) => new Response(JSON.stringify(corpo), { status });
const Conteudo = () => <p>conteúdo do {usePapel()}</p>;
const abrir = () => render(<Moldura><Conteudo /></Moldura>);
const logado = (papel: "equipe" | "coordenador" | "dono", ...depois: Response[]) => {
  const f = vi.fn().mockResolvedValueOnce(resposta(200, { nome: "Ana", papel }));
  for (const r of depois) f.mockResolvedValueOnce(r);
  vi.stubGlobal("fetch", f);
  return f;
};
const nav = () => screen.getByRole("navigation", { name: "Páginas" });
const itensDaBarra = () => [...nav().querySelectorAll("a:not(.so-pc), button")].map((el) => el.textContent);
const menuUsuario = () => within(document.querySelector(".usuario") as HTMLElement);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
  delete document.documentElement.dataset.tema;
});

describe("<Moldura/> (specs/011)", () => {
  it("sem sessão: só o cartão de login, sem menu", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(resposta(401, { erro: "x" })));
    abrir();
    expect(await screen.findByLabelText("E-mail")).toBeTruthy();
    expect(screen.queryByRole("navigation")).toBeNull();
    expect(screen.queryByText(/conteúdo/)).toBeNull();
  });

  it("com sessão: todas as páginas do dono, título da página e o usuário no topo (R15)", async () => {
    logado("dono");
    abrir();
    expect(await screen.findByText("conteúdo do dono")).toBeTruthy();
    expect([...nav().querySelectorAll("a")].map((a) => [a.textContent, a.getAttribute("href")])).toEqual([
      ["Início", "/"], ["Kanban", "/kanban"], ["Cards", "/cards"], ["Agenda", "/agenda"], ["Ronda", "/ronda"], ["Pessoas", "/pessoas"],
    ]);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Cards");
    expect(screen.getByRole("button", { name: "Ana, Dono: menu" })).toBeTruthy();
    expect(within(nav()).getByRole("link", { name: "Cards" }).getAttribute("aria-current")).toBe("page");
  });

  it("barra do celular do dono: até 5 itens, com Mais (R16, aprovado em 13/12)", async () => {
    logado("dono");
    abrir();
    await screen.findByText("conteúdo do dono");
    expect(itensDaBarra()).toEqual(["Início", "Kanban", "Agenda", "Ronda", "Mais"]);
    const mais = screen.getByRole("button", { name: "Mais" });
    fireEvent.click(mais);
    expect(mais.getAttribute("aria-expanded")).toBe("true");
    const linha = document.getElementById("menu-mais")!;
    expect([...linha.querySelectorAll(".so-celular-mais")].map((el) => el.textContent)).toEqual(["Cards", "Pessoas", "Trocar senha", "Sair"]);
    expect(within(linha).getByRole("group", { name: "Tema" })).toBeTruthy();
  });

  it("equipe: Início, Kanban e Cards; na barra, os três e Mais", async () => {
    logado("equipe");
    abrir();
    await screen.findByText("conteúdo do equipe");
    expect([...nav().querySelectorAll("a")].map((a) => a.textContent)).toEqual(["Início", "Kanban", "Cards"]);
    expect(itensDaBarra()).toEqual(["Início", "Kanban", "Cards", "Mais"]);
  });

  it("coordenador: as páginas da equipe e Pessoas, que vai para o Mais no celular", async () => {
    logado("coordenador");
    abrir();
    await screen.findByText("conteúdo do coordenador");
    expect([...nav().querySelectorAll("a")].map((a) => a.textContent)).toEqual(["Início", "Kanban", "Cards", "Pessoas"]);
    expect(itensDaBarra()).toEqual(["Início", "Kanban", "Cards", "Mais"]);
    expect(screen.getByRole("button", { name: "Ana, Coordenador: menu" })).toBeTruthy();
  });

  it("depois de entrar, mostra o conteúdo sem recarregar e guarda o nome", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(resposta(401, { erro: "x" })).mockResolvedValueOnce(resposta(200, { nome: "Ana", papel: "equipe" })));
    abrir();
    fireEvent.change(await screen.findByLabelText("E-mail"), { target: { value: "ana@exemplo.test" } });
    fireEvent.change(screen.getByLabelText("Senha"), { target: { value: "senha-da-ana" } });
    fireEvent.click(screen.getByRole("button", { name: "Entrar" }));
    expect(await screen.findByText("conteúdo do equipe")).toBeTruthy();
    expect(localStorage.getItem("nc-nome")).toBe("Ana");
  });

  it("Sair pelo menu do usuário apaga a sessão e o nome e volta para o login", async () => {
    const f = logado("equipe", resposta(200, { ok: true }));
    abrir();
    fireEvent.click(await screen.findByRole("button", { name: "Ana, Colaborador: menu" }));
    fireEvent.click(menuUsuario().getByRole("button", { name: "Sair" }));
    expect(await screen.findByLabelText("E-mail")).toBeTruthy();
    expect([f.mock.calls[1][0], f.mock.calls[1][1].method]).toEqual(["/api/sessao", "DELETE"]);
    expect(localStorage.getItem("nc-nome")).toBeNull();
  });

  it("se sair falhar, avisa e continua na página", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(resposta(200, { nome: "Ana", papel: "equipe" })).mockRejectedValue(new Error("rede")));
    abrir();
    fireEvent.click(await screen.findByRole("button", { name: "Ana, Colaborador: menu" }));
    fireEvent.click(menuUsuario().getByRole("button", { name: "Sair" }));
    expect((await screen.findByRole("alert")).textContent).toMatch(/sair/);
    expect(screen.getByText("conteúdo do equipe")).toBeTruthy();
  });

  it("Trocar senha abre a janela", async () => {
    logado("equipe");
    abrir();
    fireEvent.click(await screen.findByRole("button", { name: "Ana, Colaborador: menu" }));
    fireEvent.click(menuUsuario().getByRole("button", { name: "Trocar senha" }));
    expect(screen.getByRole("dialog", { name: "Trocar senha" })).toBeTruthy();
  });

  it("um 401 em qualquer chamada posterior volta para o login", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(resposta(200, { nome: "Ana", papel: "equipe" })).mockResolvedValue(resposta(401, { erro: "x" })));
    abrir();
    await screen.findByText(/conteúdo/);
    await act(() => http.chamar("/api/pacotes").catch(() => {}));
    expect(await screen.findByLabelText("E-mail")).toBeTruthy();
  });

  it("recolher o menu fica salvo; o tema troca e fica salvo (R12, V1)", async () => {
    vi.stubGlobal("fetch", vi.fn().mockImplementation(async () => resposta(200, { nome: "Ana", papel: "equipe" })));
    abrir();
    await screen.findByText("conteúdo do equipe");
    fireEvent.click(screen.getByRole("button", { name: "Recolher o menu" }));
    expect(localStorage.getItem("nc-menu-recolhido")).toBe("1");
    expect(screen.getByRole("button", { name: "Escuro" }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Claro" }));
    expect(localStorage.getItem("nc-tema")).toBe("claro");
    expect(document.documentElement.dataset.tema).toBe("claro");
    cleanup();
    abrir();
    expect(await screen.findByRole("button", { name: "Abrir o menu" })).toBeTruthy();
    expect(await screen.findByRole("button", { name: "Claro", pressed: true })).toBeTruthy();
  });
});

it("tituloDa: nome da página, a ficha e o padrão", () => {
  expect(tituloDa("/agenda")).toBe("Agenda");
  expect(tituloDa("/cards/100001")).toBe("Ficha do pacote");
  expect(tituloDa(null)).toBe("App Obra");
});
