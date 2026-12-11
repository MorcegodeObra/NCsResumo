// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { CELULAS } from "@/compartilhado/obra/catalogo";
import type { CelulaRonda } from "@/compartilhado/obra/tipos";
import { SessaoTeste } from "@/front/testes/sessao";
import { pacoteVisao } from "@/front/testes/visao";
import type { PacoteVisao } from "@/compartilhado/dominio/tipos";
import Ronda from "./Ronda";

const zeradas = (): CelulaRonda[] => CELULAS.map((l) => ({ ...l, obra: 0, fvs: 0, fiscalizacao: 0, naoConformes: 0, mudouEm: null }));
const json = (status: number, corpo: unknown) => new Response(JSON.stringify(corpo), { status, headers: { "content-type": "application/json" } });
let pacotes: PacoteVisao[] = []; // os da planilha, para o selo de NC (specs/010)
let celulas = zeradas;
/** GET devolve as células e os pacotes; PUT responde com `aoMudar` (padrão: aplica a mudança). */
function servidor(aoMudar?: (corpo: any) => Response) {
  const f = vi.fn(async (url: string, init?: RequestInit) => {
    if (url === "/api/ronda") return json(200, { celulas: celulas() });
    if (url === "/api/pacotes") return json(200, { pacotes });
    const b = JSON.parse(String(init!.body));
    if (aoMudar) return aoMudar(b);
    const c = zeradas().find((x) => x.bloco === b.bloco && x.pavimento === b.pavimento && x.servico === b.servico)!;
    return json(200, { celula: { ...c, [b.campo]: b.valor, mudouEm: "2026-12-11T13:00:00.000Z" } });
  });
  vi.stubGlobal("fetch", f);
  return f;
}
const abrir = (papel: "dono" | "equipe" = "dono") => render(<SessaoTeste papel={papel}><Ronda /></SessaoTeste>);
const RADIER = "Obra de Radier, Bloco 1, Radier";
// Padrão das páginas (specs/009 R13, R14): filtros no painel e ações no menu.
const filtros = async () => {
  fireEvent.click(await screen.findByRole("button", { name: /^Filtros/ }));
  return screen.getByRole("dialog", { name: "Filtros" });
};
const acao = async (nome: string) => {
  fireEvent.click(await screen.findByRole("button", { name: "Ações" }));
  fireEvent.click(screen.getByRole("button", { name: nome }));
};

beforeEach(() => localStorage.setItem("nc-nome", "Ana"));
afterEach(() => {
  pacotes = [];
  celulas = zeradas;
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
    const painel = await filtros();
    expect(within(painel).getByRole("button", { name: /^Liberados 24$/ })).toBeTruthy();
    expect(within(painel).getByRole("button", { name: /^Não iniciado 1272$/ })).toBeTruthy();
    for (const aba of ["Por bloco", "Por serviço", "Liberados"]) expect(screen.getByRole("button", { name: aba })).toBeTruthy();
    expect(screen.getAllByRole("button", { name: /^Bloco \d+ \d+$/ })).toHaveLength(24);
    fireEvent.click(within(painel).getByRole("button", { name: /^Liberados 24$/ }));
    expect(screen.getByRole("button", { name: "Bloco 1 1" })).toBeTruthy();
    fireEvent.click(within(painel).getByRole("button", { name: "Ver 24 células" }));
    fireEvent.click(screen.getByRole("button", { name: "Tirar o filtro Liberados" }));
    expect(screen.getAllByRole("button", { name: /^Bloco \d+ 53$/ })).toHaveLength(24);
  });

  it("R3/R9: tocar muda na hora e grava só aquele campo, com o autor", async () => {
    const f = servidor();
    abrir();
    fireEvent.click(await screen.findByRole("button", { name: /^Bloco 1 \d+$/ }));
    const botao = screen.getByRole("button", { name: new RegExp(`^${RADIER}: Não iniciado`) });
    await act(async () => fireEvent.click(botao));
    expect(screen.getByRole("button", { name: new RegExp(`^${RADIER}: Em andamento`) })).toBeTruthy();
    const put = f.mock.calls.find(([u]) => u === "/api/ronda/celula")!;
    expect(JSON.parse(String(put[1]!.body))).toEqual({ autor: "Ana", bloco: 1, pavimento: "Radier", servico: "Radier", campo: "obra", valor: 1 });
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
    await acao("Imprimir: Disponíveis para executar");
    expect(imprimir).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("heading", { name: /Disponíveis para executar/ })).toBeNull(); // some depois de imprimir
    fireEvent.click(screen.getByRole("button", { name: "Ações" }));
    expect(screen.getByRole("button", { name: "Exportar Excel" })).toBeTruthy();
  });

  it("R4: a situação aparece em cada célula", async () => {
    servidor();
    abrir();
    fireEvent.click(await screen.findByRole("button", { name: /^Bloco 1 \d+$/ }));
    const item = screen.getByRole("listitem", { name: "Térreo · Alvenaria" });
    expect(within(item).getByText("Bloqueado: aguarda Radier")).toBeTruthy();
  });

  it("specs/010 R4: célula com pacote em Aberto ou Corrigido mostra o selo de NCs, que leva à ficha; o resto não", async () => {
    const celula = { bloco: 1, pavimento: "Térreo", servico: "Alvenaria" };
    pacotes = [
      pacoteVisao({ codigo: "100001", celula }),
      pacoteVisao({ codigo: "100009", celula, coluna: "concluido" }),
      pacoteVisao({ codigo: "100010", celula, arquivadoEm: "2026-12-01T10:00:00Z" }),
    ];
    servidor();
    abrir();
    fireEvent.click(await screen.findByRole("button", { name: /^Bloco 1 \d+$/ }));
    const selo = await screen.findByRole("link", { name: "3 NCs do pacote 100001" });
    expect(selo.getAttribute("href")).toBe("/cards/100001");
    expect(screen.getAllByRole("link", { name: /NCs? do pacote/ })).toHaveLength(1);
  });

  it("specs/010 R5: o selo não muda a situação; Divergência mostra FVS e Fiscalização OK com NC aberta", async () => {
    const celula = { bloco: 2, pavimento: "Térreo", servico: "Alvenaria" };
    celulas = () => zeradas().map((c) => (c.bloco === 2 && c.pavimento === "Térreo" && c.servico === "Alvenaria" ? { ...c, obra: 2, fvs: 1, fiscalizacao: 1 } : c));
    pacotes = [pacoteVisao({ codigo: "100002", celula })];
    servidor();
    abrir();
    const painel = await filtros();
    fireEvent.click(await within(painel).findByRole("button", { name: /^Divergência 1$/ }));
    fireEvent.click(within(painel).getByRole("button", { name: "Ver 1 célula" }));
    fireEvent.click(screen.getByRole("button", { name: "Bloco 2 1" }));
    expect(screen.getByRole("link", { name: "3 NCs do pacote 100002" })).toBeTruthy();
  });

  it("specs/010 R9: cada célula tem Agendar FVS, que abre a agenda preenchida com a célula", async () => {
    servidor();
    abrir();
    fireEvent.click(await screen.findByRole("button", { name: /^Bloco 1 \d+$/ }));
    const link = screen.getByRole("link", { name: "Agendar FVS de Radier, Bloco 1, Radier" });
    const s = JSON.parse(new URLSearchParams(link.getAttribute("href")!.split("?")[1]).get("agendar")!);
    expect(s).toEqual({ texto: "FVS de Radier no Bloco 1, Radier", prazo: null, ligacao: { celula: { bloco: 1, pavimento: "Radier", servico: "Radier" } } });
  });
});
