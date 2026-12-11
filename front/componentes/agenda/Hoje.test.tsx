// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { fetchAgenda, patches, tarefa } from "@/front/testes/agenda";
import Hoje from "./Hoje";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-10T10:30:00-03:00"));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const GRAUTE = tarefa({ pagina: "pag-2", base: "fiscalizacoes", titulo: "Graute bloco 8", status: "Agendada", inicio: "2026-12-10T08:00:00-03:00", fim: "2026-12-10T09:15:00-03:00", duracao: 75 });
const FICHA = tarefa();

describe("<Hoje/>", () => {
  it("R16: lista as duas bases de hoje por horário, com o status", async () => {
    const f = fetchAgenda(() => [GRAUTE, FICHA]);
    render(<Hoje versao={0} aoMudar={() => {}} />);
    const itens = await screen.findAllByRole("listitem");
    expect(itens.map((li) => within(li).getByRole("heading").textContent)).toEqual(["Graute bloco 8", "Montar ficha do bloco 3"]);
    expect(itens[0].textContent).toMatch(/08:00–09:15.*Fiscalizações.*Agendada/);
    expect(f.mock.calls[0][0]).toBe("/api/agenda?de=2026-12-10&ate=2026-12-10");
  });

  it("R24: Manhã e Tarde em colunas, sempre; Dia todo só quando houver", async () => {
    const VISTORIA = tarefa({ pagina: "pag-3", titulo: "Vistoria", inicio: "2026-12-10", fim: null, duracao: null });
    fetchAgenda(() => [GRAUTE, FICHA, VISTORIA]);
    render(<Hoje versao={0} aoMudar={() => {}} />);
    const titulos = async (turno: string) => within(await screen.findByRole("region", { name: turno })).getAllByRole("listitem").map((li) => within(li).getByRole("heading").textContent);
    expect(await titulos("Manhã")).toEqual(["Graute bloco 8"]);
    expect(await titulos("Tarde")).toEqual(["Montar ficha do bloco 3"]);
    expect(await titulos("Dia todo")).toEqual(["Vistoria"]);
    cleanup();
    fetchAgenda(() => [GRAUTE]);
    render(<Hoje versao={0} aoMudar={() => {}} />);
    await screen.findByRole("region", { name: "Manhã" });
    expect(within(screen.getByRole("region", { name: "Tarde" })).getByText("Nada à tarde.")).toBeTruthy();
    expect(screen.queryByRole("region", { name: "Dia todo" })).toBeNull();
  });

  it("R26/R27: pendentes em cima, feitas embaixo; verde para feita, vermelho para pendente", async () => {
    const FEITA = tarefa({ pagina: "pag-4", titulo: "Reunião", status: "Concluída", inicio: "2026-12-10T07:00:00-03:00", fim: "2026-12-10T08:00:00-03:00" });
    fetchAgenda(() => [FEITA, GRAUTE]);
    render(<Hoje versao={0} aoMudar={() => {}} />);
    const itens = within(await screen.findByRole("region", { name: "Manhã" })).getAllByRole("listitem");
    expect(itens.map((li) => within(li).getByRole("heading").textContent)).toEqual(["Graute bloco 8", "Reunião"]);
    expect(itens.map((li) => li.classList.contains("feita") ? "feita" : li.classList.contains("pendente") ? "pendente" : "")).toEqual(["pendente", "feita"]);
  });

  it("Atualizar mostra que está lendo até o Notion responder", async () => {
    let soltar!: (r: Response) => void;
    const lista = () => new Response(JSON.stringify({ tarefas: [FICHA] }));
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(lista()).mockReturnValueOnce(new Promise<Response>((ok) => (soltar = ok))));
    render(<Hoje versao={0} aoMudar={() => {}} />);
    fireEvent.click(await screen.findByRole("button", { name: "Atualizar" }));
    expect(await screen.findByRole("button", { name: "Atualizando…" })).toBeTruthy();
    soltar(lista());
    expect(await screen.findByRole("button", { name: "Atualizar" })).toBeTruthy();
  });

  it("enquanto grava no Notion, avisa na tela", async () => {
    let soltar!: () => void;
    fetchAgenda(() => [FICHA], (c) => new Promise((ok) => (soltar = () => ok({ tarefa: tarefa({ status: "Concluída", ...c }) }))));
    render(<Hoje versao={0} aoMudar={() => {}} />);
    fireEvent.click(await screen.findByRole("button", { name: "Concluir Montar ficha do bloco 3" }));
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    expect((await screen.findByRole("status")).textContent).toMatch(/Falando com o Notion/);
    soltar();
    await vi.waitFor(() => expect(screen.queryByRole("status")).toBeNull());
  });

  it("concluir fiscalização: sugere a duração planejada e pede o resultado", async () => {
    const f = fetchAgenda(() => [GRAUTE]);
    render(<Hoje versao={0} aoMudar={() => {}} />);
    fireEvent.click(await screen.findByRole("button", { name: "Concluir Graute bloco 8" }));
    expect((screen.getByLabelText("Tempo real (min)") as HTMLInputElement).value).toBe("75");
    fireEvent.change(screen.getByLabelText("Tempo real (min)"), { target: { value: "80" } });
    fireEvent.change(screen.getByLabelText("Resultado"), { target: { value: "Com ressalvas" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await vi.waitFor(() => expect(patches(f)).toEqual([["/api/agenda/pag-2", { acao: "concluir", tempoReal: 80, terminou: "10:30", resultado: "Com ressalvas" }]]));
  });

  it("concluir atividade administrativa não pede resultado", async () => {
    const f = fetchAgenda(() => [FICHA]);
    render(<Hoje versao={0} aoMudar={() => {}} />);
    fireEvent.click(await screen.findByRole("button", { name: "Concluir Montar ficha do bloco 3" }));
    expect(screen.queryByLabelText("Resultado")).toBeNull();
    // R25: sugere agora (10:30) e aceita a hora em que terminou de fato
    expect((screen.getByLabelText("Terminou às") as HTMLInputElement).value).toBe("10:30");
    fireEvent.change(screen.getByLabelText("Terminou às"), { target: { value: "09:40" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await vi.waitFor(() => expect(patches(f)).toEqual([["/api/agenda/pag-1", { acao: "concluir", tempoReal: 30, terminou: "09:40" }]]));
  });

  it("specs/010 R10: tarefa ligada a uma célula pergunta a FVS; o padrão é não mudar", async () => {
    localStorage.setItem("nc-nome", "Ana");
    const FVS = { ...GRAUTE, ligacao: { celula: { bloco: 3, pavimento: "3º pav.", servico: "Alvenaria" } } };
    const f = fetchAgenda(() => [FVS]);
    render(<Hoje versao={0} aoMudar={() => {}} />);
    fireEvent.click(await screen.findByRole("button", { name: "Concluir Graute bloco 8" }));
    expect((screen.getByLabelText("FVS de Alvenaria, Bloco 3, 3º pav.") as HTMLSelectElement).value).toBe("");
    fireEvent.change(screen.getByLabelText("Resultado"), { target: { value: "Aprovado" } });
    fireEvent.change(screen.getByLabelText("FVS de Alvenaria, Bloco 3, 3º pav."), { target: { value: "1" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await vi.waitFor(() => expect(patches(f)).toEqual([["/api/agenda/pag-2", { acao: "concluir", tempoReal: 75, terminou: "10:30", resultado: "Aprovado", fvs: 1, autor: "Ana" }]]));
    localStorage.clear();
  });

  it("specs/010: se a Ronda não foi marcada, avisa para marcar à mão", async () => {
    const FVS = { ...FICHA, ligacao: { celula: { bloco: 3, pavimento: "3º pav.", servico: "Alvenaria" } } };
    fetchAgenda(() => [FVS], () => ({ tarefa: { ...FVS, status: "Concluída" }, ronda: "falhou" }));
    render(<Hoje versao={0} aoMudar={() => {}} />);
    fireEvent.click(await screen.findByRole("button", { name: "Concluir Montar ficha do bloco 3" }));
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    expect(await screen.findByText(/A tarefa foi concluída, mas a Ronda não foi marcada/)).toBeTruthy();
  });

  it("sem ligação a célula, não pergunta a FVS", async () => {
    fetchAgenda(() => [{ ...FICHA, ligacao: { codigos: ["100001"] } }]);
    render(<Hoje versao={0} aoMudar={() => {}} />);
    fireEvent.click(await screen.findByRole("button", { name: "Concluir Montar ficha do bloco 3" }));
    expect(screen.queryByLabelText(/^FVS de/)).toBeNull();
  });

  it("R17: Atualizar mostra o que mudou no Notion", async () => {
    let inicio = "2026-12-10T15:15:00-03:00";
    fetchAgenda(() => [tarefa({ inicio, fim: null })]);
    render(<Hoje versao={0} aoMudar={() => {}} />);
    expect(await screen.findByText(/15:15/)).toBeTruthy();
    inicio = "2026-12-10T16:00:00-03:00";
    fireEvent.click(screen.getByRole("button", { name: "Atualizar" }));
    expect(await screen.findByText(/16:00/)).toBeTruthy();
  });

  it("dia vazio e erro", async () => {
    fetchAgenda(() => []);
    render(<Hoje versao={0} aoMudar={() => {}} />);
    expect(await screen.findByText("Nada marcado para hoje.")).toBeTruthy();
    cleanup();
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ erro: "A agenda não está ligada ao Notion." }), { status: 503 })));
    render(<Hoje versao={0} aoMudar={() => {}} />);
    expect((await screen.findByRole("alert")).textContent).toBe("A agenda não está ligada ao Notion.");
  });
});
