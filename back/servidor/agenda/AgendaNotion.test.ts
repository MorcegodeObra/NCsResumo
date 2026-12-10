import { beforeEach, describe, expect, it, vi } from "vitest";
import { notionFicticio, paginaFicticia } from "@/back/testes/notion";
import { AgendaNotion } from "./AgendaNotion";

let n: ReturnType<typeof notionFicticio>;
let esperar: (ms: number) => Promise<void>;
let agenda: AgendaNotion;
beforeEach(() => {
  n = notionFicticio();
  esperar = vi.fn(async (_ms: number) => {});
  agenda = new AgendaNotion(n.fetch, () => "segredo-de-teste", esperar);
});

const pagina = (base: "fiscalizacoes" | "administrativas", titulo: string, inicio: string | null, status: any = "Agendada") => {
  const p = paginaFicticia({ base, titulo, inicio, status });
  n.paginas.push(p);
  return p;
};

describe("AgendaNotion", () => {
  it("sem NOTION_TOKEN: 503 avisando que falta ligar", async () => {
    await expect(new AgendaNotion(n.fetch, () => undefined).listar("2026-12-10", "2026-12-10")).rejects.toMatchObject({ status: 503, message: "A agenda não está ligada ao Notion." });
    expect(n.chamadas).toHaveLength(0);
  });

  it("lista as duas bases, segue a paginação, tira as canceladas e ordena por início", async () => {
    pagina("fiscalizacoes", "F3", "2026-12-10T15:00:00-03:00");
    pagina("fiscalizacoes", "F1", "2026-12-10T08:00:00-03:00");
    pagina("fiscalizacoes", "F2", "2026-12-10T10:00:00-03:00", null);
    pagina("administrativas", "A1", "2026-12-10T09:00:00-03:00");
    pagina("administrativas", "Cancelada", "2026-12-10T11:00:00-03:00", "Cancelada");
    pagina("administrativas", "Outro dia", "2026-12-12T11:00:00-03:00");
    const t = await agenda.listar("2026-12-10", "2026-12-10");
    expect(t.map((x) => [x.titulo, x.status])).toEqual([["F1", "Agendada"], ["A1", "Agendada"], ["F2", "Agendada"], ["F3", "Agendada"]]);
    const consultas = n.chamadas.filter((c) => c.url.includes("/query"));
    expect(consultas.length).toBe(3); // 3 fiscalizações em 2 páginas; administrativas em 1
    expect(consultas[0].url).toContain("filter_properties");
    expect(consultas[0].corpo.filter.and[0].date.on_or_after).toBe("2026-12-10T00:00:00-03:00");
  });

  it("envia os cabeçalhos do contrato", async () => {
    const f = vi.fn(n.fetch);
    await new AgendaNotion(f as any, () => "tk").listar("2026-12-10", "2026-12-10");
    const init = f.mock.calls[0][1] as RequestInit;
    expect(init.headers).toMatchObject({ Authorization: "Bearer tk", "Notion-Version": "2026-03-11", "Content-Type": "application/json" });
    expect(init.signal).toBeDefined();
  });

  it("leitura com 429 espera o Retry-After (até 3 s) e tenta uma vez", async () => {
    pagina("fiscalizacoes", "F1", "2026-12-10T08:00:00-03:00");
    n.falhas.push(n.json({}, 429, { "retry-after": "10" }));
    expect(await agenda.listar("2026-12-10", "2026-12-10")).toHaveLength(1);
    expect(esperar).toHaveBeenCalledWith(3000);
    n.falhas.push(n.json({}, 429), n.json({}, 429));
    await expect(agenda.listar("2026-12-10", "2026-12-10")).rejects.toMatchObject({ status: 503, message: "O Notion não respondeu. Tente de novo." });
  });

  it.each([
    ["401", () => n.json({}, 401), "A agenda não está ligada ao Notion."],
    ["403", () => n.json({}, 403), "A agenda não está ligada ao Notion."],
    ["500", () => n.json({}, 500), "O Notion não respondeu. Tente de novo."],
    ["demora", () => Object.assign(new Error("tempo"), { name: "TimeoutError" }), "O Notion não respondeu. Tente de novo."],
    ["rede", () => new TypeError("fetch failed"), "O Notion não respondeu. Tente de novo."],
  ])("%s → 503", async (_, falha, msg) => {
    n.falhas.push(falha() as any);
    await expect(agenda.buscar("pag-x")).rejects.toMatchObject({ status: 503, message: msg });
  });

  it("400 do Notion vira 503 com o motivo", async () => {
    n.falhas.push(n.json({ message: "Status is not a property that exists." }, 400));
    await expect(agenda.buscar("pag-x")).rejects.toMatchObject({ status: 503, message: expect.stringContaining("Status") });
  });

  it("criação não é repetida sozinha", async () => {
    n.falhas.push(n.json({}, 429));
    await expect(agenda.criar({ base: "administrativas", titulo: "T", inicio: "a", fim: "b", duracao: 30, status: "A fazer" })).rejects.toMatchObject({ status: 503 });
    expect(n.chamadas).toHaveLength(1);
    expect(n.paginas).toHaveLength(0);
  });

  it("cria na base certa e devolve a tarefa", async () => {
    const t = await agenda.criar({ base: "fiscalizacoes", titulo: "Graute B8", inicio: "2026-12-10T15:15:00-03:00", fim: "2026-12-10T16:30:00-03:00", duracao: 75, status: "A fazer" });
    expect(n.chamadas[0].corpo.parent).toEqual({ type: "data_source_id", data_source_id: "56a26458-08ca-4137-82ea-de682bab959a" });
    expect(t).toMatchObject({ base: "fiscalizacoes", titulo: "Graute B8", status: "A fazer", duracao: 75, inicio: "2026-12-10T15:15:00-03:00" });
  });

  it("buscar: página inexistente ou de outra base é null", async () => {
    expect(await agenda.buscar("nao-existe")).toBeNull();
    const p = pagina("administrativas", "x", null);
    p.parent.data_source_id = "outra-base";
    expect(await agenda.buscar(p.id)).toBeNull();
    expect(await agenda.buscar("../users")).toBeNull();
  });

  it("muda pelas propriedades da base da tarefa", async () => {
    const p = pagina("administrativas", "x", "2026-12-10T09:00:00-03:00");
    const t = (await agenda.buscar(p.id))!;
    const m = await agenda.mudar(t, { status: "Cancelada", inicio: null, observacoes: "obs" });
    expect(m).toMatchObject({ status: "Cancelada", inicio: null, observacoes: "obs" });
    expect(n.chamadas.at(-1)).toMatchObject({ metodo: "PATCH" });
  });
});
