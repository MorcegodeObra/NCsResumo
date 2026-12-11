import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { bancoDeTeste } from "@/back/testes/banco";
import { notionFicticio, paginaFicticia } from "@/back/testes/notion";
import { AgendaNotion } from "../agenda/AgendaNotion";
import { ServicoAgenda } from "./ServicoAgenda";

const AGORA = Date.parse("2026-12-10T10:30:00-03:00"); // quinta
let banco: Awaited<ReturnType<typeof bancoDeTeste>>;
let n: ReturnType<typeof notionFicticio>;
let fetchAgenda: typeof fetch;
let s: ServicoAgenda;
let seq = 0;
const id = () => `00000000-0000-4000-8000-${String(++seq).padStart(12, "0")}`;

beforeEach(async () => {
  banco = await bancoDeTeste();
  n = notionFicticio();
  fetchAgenda = n.fetch;
  s = new ServicoAgenda(banco, new AgendaNotion((...a) => fetchAgenda(...a), () => "tk", async () => {}), () => AGORA);
  // Ocupado das 8h às 12h e das 13h às 15h15 (spec.md, critérios de aceite).
  n.paginas.push(
    paginaFicticia({ base: "fiscalizacoes", titulo: "Manhã", inicio: "2026-12-10T08:00:00.000-03:00", fim: "2026-12-10T12:00:00.000-03:00", status: "Agendada" }),
    paginaFicticia({ base: "administrativas", titulo: "Tarde", inicio: "2026-12-10T13:00:00.000-03:00", fim: "2026-12-10T15:15:00.000-03:00", status: null }),
  );
});
afterEach(() => banco.fechar());

const lancar = (texto: string, extra = {}) => s.lancar({ id: id(), texto, ...extra });
const criada = async (texto: string, extra = {}) => {
  const r = await lancar(texto, extra);
  if (r.situacao !== "criada") throw new Error(`esperava criada, veio ${r.situacao}`);
  return r.tarefa;
};

describe("ServicoAgenda.lancar", () => {
  it.each([
    ["A1", "montar ficha do bloco 3", "2026-12-10T15:15:00-03:00", "2026-12-10T15:45:00-03:00", "administrativas"],
    ["A2", "conferir graute bloco 8 segundo pavimento", "2026-12-10T15:15:00-03:00", "2026-12-10T16:30:00-03:00", "fiscalizacoes"],
    ["A3", "fichas de medição, 2 horas", "2026-12-11T08:00:00-03:00", "2026-12-11T10:00:00-03:00", "administrativas"],
    ["A4", "fiscalização completa de alvenaria bloco 7", "2026-12-11T08:00:00-03:00", "2026-12-11T13:00:00-03:00", "fiscalizacoes"],
    ["A5", "treinamento segunda às 14h", "2026-12-14T14:00:00-03:00", "2026-12-14T15:00:00-03:00", "fiscalizacoes"],
    ["A7", "ligar para o fornecedor", "2026-12-10T15:15:00-03:00", "2026-12-10T16:15:00-03:00", "administrativas"],
  ])("%s %s", async (_, texto, inicio, fim, base) => {
    expect(await criada(texto)).toMatchObject({ inicio, fim, base, status: "A fazer" });
  });

  it("A6 conflito: avisa com quem e não grava; confirmando, grava", async () => {
    const r = await lancar("reunião hoje às 14h");
    expect(r).toMatchObject({ situacao: "conflito", proposta: { titulo: "Reunião", inicio: "2026-12-10T14:00:00-03:00", duracao: 60 }, com: [{ titulo: "Tarde" }] });
    expect(n.paginas).toHaveLength(2);
    expect(await banco.consulta("SELECT * FROM agenda_lancamentos")).toHaveLength(0);
    expect(await criada("reunião hoje às 14h", { confirmarConflito: true })).toMatchObject({ inicio: "2026-12-10T14:00:00-03:00" });
  });

  it("fora da jornada e dividir", async () => {
    expect(await lancar("reunião amanhã às 18h")).toMatchObject({ situacao: "fora_da_jornada", proposta: { inicio: "2026-12-11T18:00:00-03:00" } });
    expect(await lancar("fichas de medição, 10 horas")).toEqual({ situacao: "dividir", duracao: 600 });
  });

  it("tempo previsto: tarefa parecida usa a duração das anteriores, já com o Alterar; dita vence", async () => {
    const t = await criada("ligar para o fornecedor");
    expect(t.duracao).toBe(60);
    await s.mudar(t.pagina, { acao: "mover", inicio: "2026-12-10T15:30:00-03:00", duracao: 30 });
    const r = await lancar("ligar pro fornecedor");
    expect(r).toMatchObject({ situacao: "criada", tarefa: { duracao: 30 }, parecidas: 1 });
    const dita = await lancar("ligar pro fornecedor, 2 horas");
    expect(dita).toMatchObject({ situacao: "criada", tarefa: { duracao: 120 } });
    expect(dita).not.toHaveProperty("parecidas");
  });

  it("Alterar: início, duração e base vencem o que foi entendido", async () => {
    const t = await criada("montar ficha", { inicio: "2026-12-11T09:00:00-03:00", duracao: 50, base: "fiscalizacoes" });
    expect(t).toMatchObject({ base: "fiscalizacoes", inicio: "2026-12-11T09:00:00-03:00", fim: "2026-12-11T09:50:00-03:00", duracao: 50 });
  });

  it("repetir o mesmo id devolve a mesma tarefa, sem duplicar (R6)", async () => {
    const pedido = { id: id(), texto: "montar ficha do bloco 3" };
    const a = await s.lancar(pedido);
    const b = await s.lancar(pedido);
    expect(b).toEqual(a);
    expect(n.paginas).toHaveLength(3);
  });

  it("A10 Notion fora do ar: a tentativa seguinte cria uma só tarefa", async () => {
    const pedido = { id: id(), texto: "montar ficha do bloco 3" };
    n.falhas.push(n.json({}, 200), n.json({}, 200)); // as duas leituras passam vazias
    n.falhas.push(new TypeError("fora do ar"));
    await expect(s.lancar(pedido)).rejects.toMatchObject({ status: 503 });
    expect(await banco.consulta("SELECT pagina_id FROM agenda_lancamentos")).toEqual([{ pagina_id: null }]);
    expect(await s.lancar(pedido)).toMatchObject({ situacao: "criada", tarefa: { titulo: "Montar ficha do bloco 3" } });
    expect(n.paginas).toHaveLength(3);
  });

  it("falha depois de o Notion gravar: acha a página e não duplica", async () => {
    const pedido = { id: id(), texto: "montar ficha do bloco 3" };
    let quebrar = true;
    fetchAgenda = async (u, i) => {
      const r = await n.fetch(u, i);
      if (quebrar && i?.method === "POST" && String(u).endsWith("/pages")) {
        quebrar = false;
        throw new TypeError("caiu na volta");
      }
      return r;
    };
    await expect(s.lancar(pedido)).rejects.toMatchObject({ status: 503 });
    expect(n.paginas).toHaveLength(3);
    const r = await s.lancar(pedido);
    expect(r).toMatchObject({ situacao: "criada", tarefa: { pagina: n.paginas[2].id } });
    expect(n.paginas).toHaveLength(3);
    expect(await banco.consulta("SELECT pagina_id FROM agenda_lancamentos")).toEqual([{ pagina_id: n.paginas[2].id }]);
  });

  it("A12 sem token: 503", async () => {
    const sem = new ServicoAgenda(banco, new AgendaNotion(n.fetch, () => undefined), () => AGORA);
    await expect(sem.lancar({ id: id(), texto: "x" })).rejects.toMatchObject({ status: 503, message: "A agenda não está ligada ao Notion." });
  });
});

describe("ServicoAgenda.mudar", () => {
  it("confirmar: Agendada", async () => {
    const t = await criada("montar ficha");
    expect(await s.mudar(t.pagina, { acao: "confirmar" })).toMatchObject({ tarefa: { status: "Agendada" } });
  });

  it("mover: livre grava; em conflito pergunta", async () => {
    const t = await criada("montar ficha");
    expect(await s.mudar(t.pagina, { acao: "mover", inicio: "2026-12-10T14:00:00-03:00", duracao: 30 })).toMatchObject({ situacao: "conflito", com: [{ titulo: "Tarde" }] });
    expect(await s.mudar(t.pagina, { acao: "mover", inicio: "2026-12-10T15:30:00-03:00", duracao: 45 })).toMatchObject({
      situacao: "movida",
      tarefa: { inicio: "2026-12-10T15:30:00-03:00", fim: "2026-12-10T16:15:00-03:00", duracao: 45 },
    });
  });

  it("mover sobre o próprio horário não é conflito", async () => {
    const t = await criada("montar ficha");
    expect(await s.mudar(t.pagina, { acao: "mover", inicio: t.inicio!, duracao: 60 })).toMatchObject({ situacao: "movida" });
  });

  it("A9 cancelar: sai do calendário, anota a data e a página continua", async () => {
    const t = await criada("montar ficha");
    const { tarefa } = (await s.mudar(t.pagina, { acao: "cancelar" })) as any;
    expect(tarefa).toMatchObject({ status: "Cancelada", inicio: null, observacoes: expect.stringContaining("10/12/2026 15:15") });
    expect(n.paginas).toHaveLength(3);
    expect(n.chamadas.some((c) => c.metodo === "DELETE")).toBe(false);
  });

  it("concluir: fiscalização pede resultado; Com ressalvas vira status", async () => {
    const f = await criada("graute bloco 8");
    await expect(s.mudar(f.pagina, { acao: "concluir", tempoReal: 70 })).rejects.toMatchObject({ status: 400 });
    expect(await s.mudar(f.pagina, { acao: "concluir", tempoReal: 70, resultado: "Com ressalvas" })).toMatchObject({ tarefa: { status: "Com ressalvas", tempoReal: 70 } });
    const a = await criada("montar ficha");
    expect(await s.mudar(a.pagina, { acao: "concluir", tempoReal: 25 })).toMatchObject({ tarefa: { status: "Concluída", tempoReal: 25 } });
    expect(n.chamadas.at(-1)!.corpo.properties.Resultado).toBeUndefined();
  });

  it("concluir (R25): o horário vira o real, pela hora em que terminou (ou agora)", async () => {
    const a = await criada("montar ficha");
    expect(await s.mudar(a.pagina, { acao: "concluir", tempoReal: 25 })).toMatchObject({ tarefa: { inicio: "2026-12-10T10:00:00-03:00", fim: "2026-12-10T10:30:00-03:00" } });
    const b = await criada("treinamento segunda às 14h");
    expect(await s.mudar(b.pagina, { acao: "concluir", tempoReal: 60, terminou: "16:07", resultado: "Aprovado" })).toMatchObject({ tarefa: { inicio: "2026-12-14T15:15:00-03:00", fim: "2026-12-14T16:15:00-03:00" } });
  });

  it("página que não existe ou de outra base: 404", async () => {
    await expect(s.mudar("nao-existe", { acao: "confirmar" })).rejects.toMatchObject({ status: 404 });
    n.paginas[0].parent.data_source_id = "outra";
    await expect(s.mudar(n.paginas[0].id, { acao: "cancelar" })).rejects.toMatchObject({ status: 404 });
  });
});

describe("ServicoAgenda.listar", () => {
  it("devolve as tarefas do intervalo", async () => {
    expect((await s.listar("2026-12-10", "2026-12-10")).map((t) => t.titulo)).toEqual(["Manhã", "Tarde"]);
  });
});
