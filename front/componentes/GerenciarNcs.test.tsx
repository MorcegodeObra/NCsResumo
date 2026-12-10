// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { SessaoTeste } from "@/front/testes/sessao";
import { pacoteVisao } from "@/front/testes/visao";
import GerenciarNcs from "./GerenciarNcs";

const RESOLVIDAS = [
  { codigo: "100001", tarefa: "Alvenaria", bloco: "Bloco 1", pavimento: "3º PAV.", saiu: false, ncs: [{ id: "9001", item: "Esquadro", descricao: "esquadro incompatível", sublocal: "AP 01", por: "importação" }] },
  { codigo: "100002", tarefa: "Reboco", bloco: "Bloco 2", pavimento: "TÉRREO", saiu: true, ncs: [{ id: "9102", item: "Limpeza", descricao: "entulho", sublocal: "Apto 4", por: "Ana" }] },
];
const abrir = (papel: "equipe" | "dono") => {
  const f = vi.fn(async (url: string) =>
    new Response(JSON.stringify(url === "/api/pacotes/resolvidas" ? { pacotes: RESOLVIDAS } : { pacotes: [pacoteVisao({ codigo: "100003", arquivadoEm: "2026-11-26T10:00:00Z" })] })),
  );
  vi.stubGlobal("fetch", f);
  render(<SessaoTeste papel={papel}><GerenciarNcs /></SessaoTeste>);
  return f;
};
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("<GerenciarNcs/>", () => {
  it("R22: Importar leva à importação; a equipe não vê o Arquivo", () => {
    abrir("equipe");
    expect(screen.getByRole("link", { name: "Importar planilha" }).getAttribute("href")).toBe("/importar");
    expect(screen.queryByRole("button", { name: "Arquivo" })).toBeNull();
  });

  it("R22: o dono abre o Arquivo numa janela e fecha", async () => {
    abrir("dono");
    fireEvent.click(screen.getByRole("button", { name: "Arquivo" }));
    const janela = screen.getByRole("dialog", { name: "Arquivo" });
    expect(await within(janela).findByRole("heading", { name: "Cards arquivados (1)" })).toBeTruthy();
    fireEvent.click(within(janela).getByRole("button", { name: "Fechar" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("R23: Resolvidas lista os cards resumidos, avisando quando sai o card inteiro", async () => {
    const f = abrir("equipe");
    fireEvent.click(screen.getByRole("button", { name: "Resolvidas" }));
    const janela = screen.getByRole("dialog", { name: "Resolvidas" });
    const cards = await within(janela).findAllByRole("article");
    expect(f).toHaveBeenCalledWith("/api/pacotes/resolvidas", expect.anything());
    expect(cards.map((c) => c.getAttribute("aria-label"))).toEqual(["Pacote 100001", "Pacote 100002"]);
    expect(cards[0].textContent).toMatch(/AP 01.*esquadro incompatível.*planilha/);
    expect(cards[1].textContent).toMatch(/Tirar o card inteiro/);
    expect(cards[1].textContent).toMatch(/entulho.*Ana/);
    expect(within(cards[0]).getByRole("link").getAttribute("href")).toBe("/cards/100001");
  });
});
