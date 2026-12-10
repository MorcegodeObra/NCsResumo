// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import Lancar from "./Lancar";

const resposta = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status });
const TAREFA = {
  pagina: "pag-1", base: "administrativas", titulo: "Montar ficha do bloco 3", status: "A fazer",
  inicio: "2026-12-10T15:15:00-03:00", fim: "2026-12-10T15:45:00-03:00", duracao: 30, tempoReal: null, observacoes: "", url: "https://notion.so/pag-1",
};
const PROPOSTA = { titulo: "Reunião", base: "administrativas", inicio: "2026-12-10T14:00:00-03:00", fim: "2026-12-10T15:00:00-03:00", duracao: 60 };
const OUTRA = { ...TAREFA, pagina: "pag-0", titulo: "Tarde", inicio: "2026-12-10T13:00:00-03:00", fim: "2026-12-10T15:15:00-03:00" };

let f: ReturnType<typeof vi.fn>;
const abrir = (...respostas: Response[]) => {
  f = vi.fn();
  for (const r of respostas) f.mockResolvedValueOnce(r);
  vi.stubGlobal("fetch", f);
  const aoMudar = vi.fn();
  render(<Lancar aoMudar={aoMudar} />);
  return aoMudar;
};
const corpo = (i: number) => JSON.parse(f.mock.calls[i][1].body);
const lancar = (texto: string) => {
  fireEvent.change(screen.getByLabelText("O que precisa fazer?"), { target: { value: texto } });
  fireEvent.click(screen.getByRole("button", { name: "Lançar" }));
};
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("<Lancar/>", () => {
  it("R1/R5: campo em foco; lança e mostra o que entendeu, com Alterar e Desfazer", async () => {
    const aoMudar = abrir(resposta({ situacao: "criada", tarefa: TAREFA }));
    expect(document.activeElement).toBe(screen.getByLabelText("O que precisa fazer?"));
    lancar("montar ficha do bloco 3");
    expect(await screen.findByText("Montar ficha do bloco 3")).toBeTruthy();
    expect(screen.getByText(/10\/12\/2026, 15:15–15:45/)).toBeTruthy();
    expect(screen.getByText(/Atividades administrativas/)).toBeTruthy();
    expect(corpo(0)).toMatchObject({ texto: "montar ficha do bloco 3", id: expect.stringMatching(/^[0-9a-f-]{36}$/) });
    expect((screen.getByLabelText("O que precisa fazer?") as HTMLInputElement).value).toBe("");
    expect(aoMudar).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Alterar" })).toBeTruthy();
    expect(screen.getByText("Tempo previsto: 30 min")).toBeTruthy();
  });

  it("enquanto o Notion não responde, avisa; depois mostra o tempo previsto pelas parecidas", async () => {
    let soltar!: (r: Response) => void;
    f = vi.fn(() => new Promise<Response>((ok) => (soltar = ok)));
    vi.stubGlobal("fetch", f);
    render(<Lancar aoMudar={() => {}} />);
    lancar("montar ficha");
    expect((await screen.findByRole("status")).textContent).toMatch(/Falando com o Notion/);
    soltar(resposta({ situacao: "criada", tarefa: { ...TAREFA, duracao: 90 }, parecidas: 3 }));
    expect(await screen.findByText("Tempo previsto: 1 h 30 min, pelo que levaram 3 tarefas parecidas")).toBeTruthy();
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("Desfazer cancela a tarefa", async () => {
    abrir(resposta({ situacao: "criada", tarefa: TAREFA }), resposta({ tarefa: { ...TAREFA, status: "Cancelada" } }));
    lancar("montar ficha");
    fireEvent.click(await screen.findByRole("button", { name: "Desfazer" }));
    expect(await screen.findByText(/Desfeito/)).toBeTruthy();
    expect(f.mock.calls[1][0]).toBe("/api/agenda/pag-1");
    expect(corpo(1)).toEqual({ acao: "cancelar" });
  });

  it("Alterar uma tarefa criada a move", async () => {
    abrir(resposta({ situacao: "criada", tarefa: TAREFA }), resposta({ situacao: "movida", tarefa: { ...TAREFA, inicio: "2026-12-10T16:00:00-03:00", fim: "2026-12-10T16:30:00-03:00" } }));
    lancar("montar ficha");
    fireEvent.click(await screen.findByRole("button", { name: "Alterar" }));
    fireEvent.change(screen.getByLabelText("Dia e hora"), { target: { value: "2026-12-10T16:00" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    expect(await screen.findByText(/16:00–16:30/)).toBeTruthy();
    expect(corpo(1)).toEqual({ acao: "mover", inicio: "2026-12-10T16:00:00-03:00", duracao: 30 });
  });

  it("R11 conflito: mostra com quem e grava só se confirmar, com o mesmo id", async () => {
    abrir(resposta({ situacao: "conflito", proposta: PROPOSTA, com: [OUTRA] }), resposta({ situacao: "criada", tarefa: { ...TAREFA, titulo: "Reunião" } }));
    lancar("reunião hoje às 14h");
    expect(await screen.findByText(/Tarde/)).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toMatch(/conflito/i);
    fireEvent.click(screen.getByRole("button", { name: "Gravar mesmo assim" }));
    expect(await screen.findByText("Reunião")).toBeTruthy();
    expect(corpo(1)).toEqual({ ...corpo(0), confirmarConflito: true });
  });

  it("Alterar a proposta manda o horário novo com o mesmo id", async () => {
    abrir(resposta({ situacao: "fora_da_jornada", proposta: PROPOSTA }), resposta({ situacao: "criada", tarefa: TAREFA }));
    lancar("reunião às 7h");
    expect((await screen.findByRole("alert")).textContent).toMatch(/fora da jornada/i);
    fireEvent.click(screen.getByRole("button", { name: "Alterar" }));
    fireEvent.change(screen.getByLabelText("Duração (min)"), { target: { value: "45" } });
    fireEvent.change(screen.getByLabelText("Base"), { target: { value: "fiscalizacoes" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await screen.findByText("Montar ficha do bloco 3");
    expect(corpo(1)).toEqual({ id: corpo(0).id, texto: "reunião às 7h", inicio: "2026-12-10T14:00:00-03:00", duracao: 45, base: "fiscalizacoes" });
  });

  it("R6: Notion fora do ar, o texto fica e Tentar de novo usa o mesmo id", async () => {
    abrir(resposta({ erro: "O Notion não respondeu. Tente de novo." }, 503), resposta({ situacao: "criada", tarefa: TAREFA }));
    lancar("montar ficha");
    expect((await screen.findByRole("alert")).textContent).toMatch(/Notion não respondeu/);
    expect((screen.getByLabelText("O que precisa fazer?") as HTMLInputElement).value).toBe("montar ficha");
    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    await screen.findByText("Montar ficha do bloco 3");
    expect(corpo(1).id).toBe(corpo(0).id);
  });

  it("dividir e sem espaço avisam", async () => {
    abrir(resposta({ situacao: "dividir", duracao: 600 }), resposta({ situacao: "sem_espaco" }));
    lancar("fichas 10 horas");
    expect((await screen.findByRole("alert")).textContent).toMatch(/divida/i);
    lancar("outra");
    await vi.waitFor(() => expect(screen.getByRole("alert").textContent).toMatch(/30 dias/));
  });
});
