// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { CELULAS } from "@/compartilhado/obra/catalogo";
import type { CelulaRonda } from "@/compartilhado/obra/tipos";
import { SessaoTeste } from "@/front/testes/sessao";
import Ronda from "./Ronda";

const zeradas = (): CelulaRonda[] => CELULAS.map(({ fvsPadrao, ...l }) => ({ ...l, obra: 0, fvs: 0, fiscalizacao: 0, naoConformes: 0, mudouEm: null }));
const json = (status: number, corpo: unknown) => new Response(JSON.stringify(corpo), { status, headers: { "content-type": "application/json" } });
/** GET devolve as células; PUT responde com `aoMudar` (padrão: aplica a mudança). */
function servidor(aoMudar?: (corpo: any) => Response) {
  const f = vi.fn(async (url: string, init?: RequestInit) => {
    if (url === "/api/ronda") return json(200, { celulas: zeradas() });
    const b = JSON.parse(String(init!.body));
    if (aoMudar) return aoMudar(b);
    const c = zeradas().find((x) => x.bloco === b.bloco && x.pavimento === b.pavimento && x.servico === b.servico)!;
    return json(200, { celula: { ...c, [b.campo]: b.valor, mudouEm: "2026-12-11T13:00:00.000Z" } });
  });
  vi.stubGlobal("fetch", f);
  return f;
}
const abrir = (papel: "dono" | "equipe" = "dono") => render(<SessaoTeste papel={papel}><Ronda /></SessaoTeste>);
const RADIER = "Obra de Concretagem de radier, Bloco 1, Radier";

beforeEach(() => localStorage.setItem("nc-nome", "Ana"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe("<Ronda/>", () => {
  it("C10: a equipe só vê o aviso", () => {
    const f = servidor();
    abrir("equipe");
    expect(screen.getByText("Só o dono vê esta página.")).toBeTruthy();
    expect(f).not.toHaveBeenCalled();
  });

  it("R1/R5: abas e filtros com os totais; o filtro vale dentro dos grupos", async () => {
    servidor();
    abrir();
    expect(await screen.findByRole("button", { name: /^Liberados 24$/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /^Não iniciado 1224$/ })).toBeTruthy();
    for (const aba of ["Por bloco", "Por serviço", "Liberados"]) expect(screen.getByRole("button", { name: aba })).toBeTruthy();
    expect(screen.getAllByRole("button", { name: /^Bloco \d+ \d+$/ })).toHaveLength(24);
    fireEvent.click(screen.getByRole("button", { name: /^Liberados 24$/ }));
    expect(screen.getByRole("button", { name: "Bloco 1 1" })).toBeTruthy();
  });

  it("R3/R9: tocar muda na hora e grava só aquele campo, com o autor", async () => {
    const f = servidor();
    abrir();
    fireEvent.click(await screen.findByRole("button", { name: /^Bloco 1 \d+$/ }));
    const botao = screen.getByRole("button", { name: new RegExp(`^${RADIER}: Não iniciado`) });
    await act(async () => fireEvent.click(botao));
    expect(screen.getByRole("button", { name: new RegExp(`^${RADIER}: Em andamento`) })).toBeTruthy();
    const put = f.mock.calls.find(([u]) => u === "/api/ronda/celula")!;
    expect(JSON.parse(String(put[1]!.body))).toEqual({ autor: "Ana", bloco: 1, pavimento: "Radier", servico: "Concretagem de radier", campo: "obra", valor: 1 });
  });

  it("R9: se a gravação falha, volta ao valor anterior e avisa", async () => {
    servidor(() => json(500, { erro: "Falhou." }));
    abrir();
    fireEvent.click(await screen.findByRole("button", { name: /^Bloco 1 \d+$/ }));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: new RegExp(`^${RADIER}: Não iniciado`) })));
    expect(screen.getByRole("button", { name: new RegExp(`^${RADIER}: Não iniciado`) })).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toMatch(/Falhou/);
  });

  it("R10: relê no Atualizar e ao voltar para a página", async () => {
    const f = servidor();
    abrir();
    fireEvent.click(await screen.findByRole("button", { name: "Atualizar" }));
    await act(async () => document.dispatchEvent(new Event("visibilitychange")));
    await vi.waitFor(() => expect(f.mock.calls.filter(([u]) => u === "/api/ronda")).toHaveLength(3));
  });

  it("R6/R7: imprime a folha escolhida e baixa o Excel", async () => {
    servidor();
    const imprimir = vi.fn();
    vi.stubGlobal("print", imprimir);
    abrir();
    fireEvent.click(await screen.findByRole("button", { name: "Imprimir: Disponíveis para executar" }));
    expect(imprimir).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("heading", { name: /Disponíveis para executar/ })).toBeNull(); // some depois de imprimir
    expect(screen.getByRole("button", { name: "Exportar Excel" })).toBeTruthy();
  });

  it("R4: a situação aparece em cada célula", async () => {
    servidor();
    abrir();
    fireEvent.click(await screen.findByRole("button", { name: /^Bloco 1 \d+$/ }));
    const item = screen.getByRole("listitem", { name: "Térreo · Execução de alvenaria - 15cm térreo" });
    expect(within(item).getByText("Bloqueado: aguarda Concretagem (Radier)")).toBeTruthy();
  });
});
