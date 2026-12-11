// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import Etiquetas from "./Etiquetas";
import MenuAcoes from "./MenuAcoes";
import PainelFiltros from "./PainelFiltros";

afterEach(cleanup);

describe("padrão de filtros e ações (specs/009 R13 a R15)", () => {
  it("Filtros mostra quantos estão ativos e abre o painel; Ver fecha, Limpar limpa", () => {
    const limpar = vi.fn();
    render(<PainelFiltros ativos={2} ver="Ver 12 cards" aoLimpar={limpar}><label>Serviço <select /></label></PainelFiltros>);
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Filtros (2 ativos)" }));
    const painel = screen.getByRole("dialog", { name: "Filtros" });
    expect(within(painel).getByLabelText("Serviço")).toBeTruthy();
    fireEvent.click(within(painel).getByRole("button", { name: "Limpar" }));
    expect(limpar).toHaveBeenCalled();
    fireEvent.click(within(painel).getByRole("button", { name: "Ver 12 cards" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("sem filtro ativo: só \"Filtros\" e sem Limpar", () => {
    render(<PainelFiltros ativos={0} ver="Ver" aoLimpar={() => {}}>x</PainelFiltros>);
    fireEvent.click(screen.getByRole("button", { name: "Filtros" }));
    expect(screen.queryByRole("button", { name: "Limpar" })).toBeNull();
  });

  it("etiquetas dos filtros ativos tiram o filtro", () => {
    const tirar = vi.fn();
    render(<Etiquetas itens={[["Urgentes", tirar]]} />);
    fireEvent.click(screen.getByRole("button", { name: "Tirar o filtro Urgentes" }));
    expect(tirar).toHaveBeenCalled();
    cleanup();
    const { container } = render(<Etiquetas itens={[]} />);
    expect(container.innerHTML).toBe("");
  });

  it("Ações abre a lista; escolher faz e fecha; Esc e toque fora fecham; itens falsos somem", () => {
    const copiar = vi.fn();
    render(<MenuAcoes acoes={[{ rotulo: "Copiar texto", fazer: copiar }, false, { rotulo: "Importar planilha", href: "/importar" }]} />);
    const botao = screen.getByRole("button", { name: "Ações" });
    expect(screen.queryByRole("button", { name: "Copiar texto" })).toBeNull();
    fireEvent.click(botao);
    expect(botao.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("link", { name: "Importar planilha" }).getAttribute("href")).toBe("/importar");
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: "Copiar texto" }));
    expect(copiar).toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Copiar texto" })).toBeNull();
    fireEvent.click(botao);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("button", { name: "Copiar texto" })).toBeNull();
    fireEvent.click(botao);
    fireEvent.pointerDown(document.body);
    expect(botao.getAttribute("aria-expanded")).toBe("false");
  });
});
