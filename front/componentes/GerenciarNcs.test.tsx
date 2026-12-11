// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { SessaoTeste } from "@/front/testes/sessao";
import { pacoteVisao } from "@/front/testes/visao";
import { useGerenciarNcs } from "./GerenciarNcs";
import MenuAcoes from "./ui/MenuAcoes";

// Importar, Concluídos e Arquivo ficam no menu Ações (specs/009 R14).
function GerenciarNcs() {
  const g = useGerenciarNcs();
  return <><MenuAcoes acoes={g.acoes} />{g.janela}</>;
}
const acoes = () => fireEvent.click(screen.getByRole("button", { name: "Ações" }));

const RESOLVIDAS = [
  { codigo: "100001", tarefa: "Alvenaria", bloco: "Bloco 1", pavimento: "3º PAV." },
  { codigo: "100002", tarefa: "Reboco", bloco: "Bloco 2", pavimento: "TÉRREO" },
];
const abrir = (papel: "equipe" | "dono") => {
  const f = vi.fn(async (url: string) =>
    new Response(JSON.stringify(url === "/api/pacotes/resolvidas" ? { pacotes: RESOLVIDAS } : { pacotes: [pacoteVisao({ codigo: "100003", arquivadoEm: "2026-11-26T10:00:00Z" })] })),
  );
  vi.stubGlobal("fetch", f);
  render(<SessaoTeste papel={papel}><GerenciarNcs /></SessaoTeste>);
  acoes();
  return f;
};
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("useGerenciarNcs", () => {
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

  it("R23: Concluídos lista só os pacotes inteiros, resumidos, com link para a ficha", async () => {
    const f = abrir("equipe");
    fireEvent.click(screen.getByRole("button", { name: "Concluídos" }));
    const janela = screen.getByRole("dialog", { name: "Pacotes concluídos" });
    const cards = await within(janela).findAllByRole("article");
    expect(f).toHaveBeenCalledWith("/api/pacotes/resolvidas", expect.anything());
    expect(cards.map((c) => c.getAttribute("aria-label"))).toEqual(["Pacote 100001", "Pacote 100002"]);
    expect(cards[0].textContent).toMatch(/Bloco 1 · 3º PAV\..*Alvenaria · 100001/);
    expect(within(cards[0]).getByRole("link").getAttribute("href")).toBe("/cards/100001");
    expect(within(janela).queryAllByRole("listitem")).toHaveLength(0);
  });
});
