// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { SessaoTeste } from "@/front/testes/sessao";
import { pacoteVisao } from "@/front/testes/visao";
import Cards from "./Cards";

const resposta = (status: number, corpo: unknown) => new Response(JSON.stringify(corpo), { status });
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
});

const pacotes = [pacoteVisao(), pacoteVisao({ codigo: "100002", bloco: "Bloco 2", pavimento: "TÉRREO", tarefa: "Reboco", origem: "fvs" })];
const abrir = (papel: "equipe" | "dono" = "equipe") => render(<SessaoTeste papel={papel}><Cards /></SessaoTeste>);
const cards = () => screen.queryAllByRole("article").map((a) => a.getAttribute("aria-label"));
// Padrão das páginas (specs/009 R13, R14): filtros no painel e ações no menu.
const acao = async (nome: string) => {
  fireEvent.click(await screen.findByRole("button", { name: "Ações" }));
  fireEvent.click(screen.getByRole("button", { name: nome }));
};
const filtros = async () => {
  fireEvent.click(await screen.findByRole("button", { name: /^Filtros/ }));
  return screen.getByRole("dialog", { name: "Filtros" });
};
const fecharFiltros = () => fireEvent.click(within(screen.getByRole("dialog", { name: "Filtros" })).getByRole("button", { name: /^Ver/ }));

describe("<Cards/>", () => {
  it("lista os cards e busca por código, local, serviço ou problema, sem acento nem caixa", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(resposta(200, { pacotes })));
    abrir();
    const campo = await screen.findByLabelText(/Buscar/);
    expect(cards()).toHaveLength(2);
    for (const q of ["100002", "terreo", "REBOCO"]) {
      fireEvent.change(campo, { target: { value: q } });
      expect(cards()).toEqual(["Pacote 100002"]);
    }
    fireEvent.change(campo, { target: { value: "nada disso" } });
    expect(screen.getByText(/Nenhum card/)).toBeTruthy();
  });

  it("não mostra as concluídas", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(resposta(200, { pacotes: [pacoteVisao(), pacoteVisao({ codigo: "100003", coluna: "concluido" })] })));
    abrir("dono");
    await screen.findByRole("article");
    expect(cards()).toEqual(["Pacote 100001"]);
  });

  it("exporta só o que está na busca", async () => {
    const escrever = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText: escrever } });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(resposta(200, { pacotes })));
    abrir();
    fireEvent.change(await screen.findByLabelText(/Buscar/), { target: { value: "100002" } });
    await acao("Copiar texto");
    await screen.findByText("Texto copiado.");
    expect(escrever.mock.calls[0][0]).toContain("Bloco 2");
    expect(escrever.mock.calls[0][0]).not.toContain("Bloco 1");
    fireEvent.click(screen.getByRole("button", { name: "Ações" }));
    expect(screen.queryByRole("button", { name: "Resumir todos" })).toBeNull();
  });

  it("Ações também copia a seleção como mensagem", async () => {
    const escrever = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText: escrever } });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(resposta(200, { pacotes })));
    abrir();
    fireEvent.click(await screen.findByRole("button", { name: "Ações" }));
    const [, doMenu] = screen.getAllByRole("button", { name: "Copiar seleção para enviar em mensagem ou WhatsApp" });
    fireEvent.click(doMenu);
    await screen.findByText(/cole no grupo/);
    expect(escrever.mock.calls[0][0]).toContain("*NCs do dia");
  });

  it("dono: Resumir todos usa a fila e troca os cards", async () => {
    const f = vi
      .fn()
      .mockResolvedValueOnce(resposta(200, { pacotes: [pacoteVisao()] }))
      .mockResolvedValueOnce(resposta(200, { pacote: pacoteVisao({ resumoIA: true }) }));
    vi.stubGlobal("fetch", f);
    abrir("dono");
    await acao("Resumir todos");
    expect(await screen.findByText("1 de 1 pacotes resumidos.")).toBeTruthy();
    expect(screen.getByText("IA")).toBeTruthy();
  });
});

describe("<Cards/> revisão da 006", () => {
  it("lembra a busca ao voltar para a tela (R3)", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => resposta(200, { pacotes }))); // um Response por carga
    const { unmount } = abrir();
    fireEvent.change(await screen.findByLabelText(/Buscar/), { target: { value: "reboco" } });
    unmount();
    abrir();
    expect(((await screen.findByLabelText(/Buscar/)) as HTMLInputElement).value).toBe("reboco");
    expect(cards()).toEqual(["Pacote 100002"]);
  });
});

describe("<Cards/> urgentes para o grupo", () => {
  it("Recorrentes e Projetos filtram os cards, e o WhatsApp leva o título deles", async () => {
    const escrever = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText: escrever } });
    vi.stubGlobal("fetch", vi.fn(async () => resposta(200, { pacotes: [{ ...pacotes[0], categoria: "projeto" }, { ...pacotes[1], categoria: "recorrente" }] })));
    abrir();
    const painel = await filtros();
    fireEvent.click(within(painel).getByRole("button", { name: /Recorrentes/ }));
    expect(cards()).toEqual(["Pacote 100002"]);
    fireEvent.click(within(painel).getByRole("button", { name: /Projetos/ })); // troca: um de cada vez
    expect(cards()).toEqual(["Pacote 100001"]);
    expect(within(painel).getByRole("button", { name: /Recorrentes/ }).getAttribute("aria-pressed")).toBe("false");
    fecharFiltros();
    fireEvent.click(screen.getByRole("button", { name: "Copiar seleção para enviar em mensagem ou WhatsApp" }));
    await screen.findByText(/cole no grupo/);
    expect(escrever.mock.calls[0][0]).toMatch(/^📋 \*NCs de projeto — /);
  });

  it("Serviço filtra pelo grupo (elétrica junta chumbamento e tubulações), e o WhatsApp leva o nome dele", async () => {
    const escrever = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText: escrever } });
    vi.stubGlobal("fetch", vi.fn(async () => resposta(200, { pacotes: [{ ...pacotes[0], tarefa: "Instalações elétricas" }, pacotes[1]] })));
    abrir();
    await filtros();
    fireEvent.change(screen.getByLabelText("Serviço"), { target: { value: "Elétrica" } });
    fecharFiltros();
    expect(cards()).toEqual(["Pacote 100001"]);
    fireEvent.click(screen.getByRole("button", { name: "Copiar seleção para enviar em mensagem ou WhatsApp" }));
    await screen.findByText(/cole no grupo/);
    expect(escrever.mock.calls[0][0]).toMatch(/^📋 \*NCs — Elétrica — /);
  });

  it("Só urgentes filtra os cards, e o WhatsApp copia só eles", async () => {
    const escrever = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText: escrever } });
    vi.stubGlobal("fetch", vi.fn(async () => resposta(200, { pacotes: [pacotes[0], { ...pacotes[1], urgente: true }] })));
    abrir();
    const botao = within(await filtros()).getByRole("button", { name: /Urgentes/ });
    expect(cards()).toHaveLength(2);
    fireEvent.click(botao);
    expect(botao.getAttribute("aria-pressed")).toBe("true");
    expect(cards()).toEqual(["Pacote 100002"]);
    fecharFiltros();
    expect(screen.getByRole("button", { name: "Filtros (1 ativo)" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Copiar seleção para enviar em mensagem ou WhatsApp" }));
    await screen.findByText(/cole no grupo/);
    const texto = escrever.mock.calls[0][0] as string;
    expect(texto).toMatch(/^🔥 \*NCs urgentes — /);
    expect(texto).toContain("Bloco 2 · TÉRREO");
    expect(texto).not.toContain("Bloco 1");
  });
});

describe("<Cards/> impressão", () => {
  it("Imprimir abre a escolha; imprime só os marcados e depois marca como impressos", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => resposta(200, { pacotes })));
    const imprimir = vi.fn(() => expect(cards()).toEqual(["Pacote 100002"])); // na hora de imprimir, só o escolhido na tela
    vi.stubGlobal("print", imprimir);
    vi.stubGlobal("confirm", vi.fn(() => true));
    abrir();
    await acao("Imprimir");
    const barra = screen.getByRole("region", { name: "Escolher o que imprimir" });
    fireEvent.click(within(barra).getByRole("button", { name: "Nenhum" }));
    fireEvent.click(screen.getByRole("checkbox", { name: /100001/ }));
    fireEvent.click(screen.getByRole("checkbox", { name: /100001/ })); // desmarca
    fireEvent.click(screen.getByRole("article", { name: "Pacote 100002" })); // clicar no card também marca
    fireEvent.click(within(barra).getByRole("button", { name: "Imprimir 1 card" }));
    await vi.waitFor(() => expect(imprimir).toHaveBeenCalledOnce());
    expect(screen.queryByRole("region", { name: "Escolher o que imprimir" })).toBeNull();
    expect(cards()).toHaveLength(2);
    expect(screen.getByText(/^Impresso/)).toBeTruthy();
    fireEvent.click(within(await filtros()).getByRole("button", { name: /Não impressos/ }));
    fecharFiltros();
    expect(cards()).toEqual(["Pacote 100001"]);
    // de novo: a escolha já começa só com o não impresso; a etiqueta tira o filtro
    fireEvent.click(screen.getByRole("button", { name: "Tirar o filtro Não impressos" }));
    expect(cards()).toHaveLength(2);
    await acao("Imprimir");
    expect(screen.getByRole("button", { name: "Imprimir 1 card" })).toBeTruthy();
    expect((screen.getByRole("checkbox", { name: /100001/ }) as HTMLInputElement).checked).toBe(true);
  });

  it("ordena por bloco e pavimento e lembra a escolha", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => resposta(200, { pacotes })));
    const { unmount } = abrir();
    await filtros();
    fireEvent.change(screen.getByLabelText("Ordenar por"), { target: { value: "local" } });
    expect(cards()).toEqual(["Pacote 100001", "Pacote 100002"]);
    unmount();
    abrir();
    await filtros();
    expect((screen.getByLabelText("Ordenar por") as HTMLSelectElement).value).toBe("local");
  });
});
