import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cookie, prepararRotas, requisicao } from "@/back/testes/rotas";
import { notionFicticio, paginaFicticia } from "@/back/testes/notion";
import { GET, POST } from "./agenda";
import { GET as SUGESTOES } from "./agendaSugestoes";
import { PATCH } from "./agendaTarefa";

let banco: Awaited<ReturnType<typeof prepararRotas>>;
let n: ReturnType<typeof notionFicticio>;
beforeEach(async () => {
  banco = await prepararRotas();
  n = notionFicticio();
  vi.stubGlobal("fetch", n.fetch);
  vi.stubEnv("NOTION_TOKEN", "tk");
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-10T10:30:00-03:00"));
});
afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  await banco.fechar();
});

type Papel = "equipe" | "dono" | null;
const get = async (q: string, papel: Papel = "dono") => GET(requisicao(`/api/agenda${q}`, { cookie: papel ? await cookie(papel) : undefined }));
const post = async (corpo: unknown, papel: Papel = "dono") => POST(requisicao("/api/agenda", { method: "POST", corpo, cookie: papel ? await cookie(papel) : undefined }));
const patch = async (pagina: string, corpo: unknown, papel: Papel = "dono") =>
  PATCH(requisicao(`/api/agenda/${pagina}`, { method: "PATCH", corpo, cookie: papel ? await cookie(papel) : undefined }), { params: Promise.resolve({ pagina }) });
const ID = "6f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a4b";

describe("/api/agenda", () => {
  it("A11: 401 sem sessão e 403 para a equipe, em todas", async () => {
    expect((await get("?de=2026-12-10&ate=2026-12-10", null)).status).toBe(401);
    expect((await get("?de=2026-12-10&ate=2026-12-10", "equipe")).status).toBe(403);
    expect((await post({ id: ID, texto: "x" }, "equipe")).status).toBe(403);
    expect((await patch("pag-1", { acao: "confirmar" }, "equipe")).status).toBe(403);
  });

  it("A12: sem NOTION_TOKEN, 503 com o aviso", async () => {
    vi.stubEnv("NOTION_TOKEN", "");
    const r = await get("?de=2026-12-10&ate=2026-12-10");
    expect(r.status).toBe(503);
    expect(await r.json()).toEqual({ erro: "A agenda não está ligada ao Notion." });
  });

  it("GET lista o intervalo; 400 fora do formato ou acima de 31 dias", async () => {
    n.paginas.push(paginaFicticia({ base: "administrativas", titulo: "Reunião", inicio: "2026-12-10T09:00:00-03:00", status: "Agendada" }));
    const r = await get("?de=2026-12-10&ate=2026-12-10");
    expect(r.status).toBe(200);
    expect((await r.json()).tarefas).toMatchObject([{ titulo: "Reunião", base: "administrativas" }]);
    for (const q of ["", "?de=2026-12-10", "?de=10/12/2026&ate=2026-12-10", "?de=2026-12-10&ate=2027-01-11", "?de=2026-12-10&ate=2026-12-09", "?de=2026-02-31&ate=2026-03-01"])
      expect((await get(q)).status, q).toBe(400);
  });

  it.each([
    ["id fora do formato", { id: "1", texto: "x" }],
    ["texto vazio", { id: ID, texto: "  " }],
    ["texto longo", { id: ID, texto: "x".repeat(301) }],
    ["início sem fuso", { id: ID, texto: "x", inicio: "2026-12-10T10:00" }],
    ["duração zero", { id: ID, texto: "x", duracao: 0 }],
    ["duração quebrada", { id: ID, texto: "x", duracao: 1.5 }],
    ["base desconhecida", { id: ID, texto: "x", base: "pessoal" }],
    ["ligação com célula fora do catálogo", { id: ID, texto: "x", ligacao: { celula: { bloco: 1, pavimento: "Cobertura", servico: "Gás" } } }],
    ["ligação com código que não é número", { id: ID, texto: "x", ligacao: { codigos: ["abc"] } }],
    ["ligação vazia", { id: ID, texto: "x", ligacao: {} }],
  ])("POST 400: %s", async (_, corpo) => expect((await post(corpo)).status).toBe(400));

  it("POST lança e repetir não duplica", async () => {
    const r = await post({ id: ID, texto: "montar ficha do bloco 3" });
    expect(await r.json()).toMatchObject({ situacao: "criada", tarefa: { inicio: "2026-12-10T10:30:00-03:00", status: "A fazer" } });
    await post({ id: ID, texto: "montar ficha do bloco 3" });
    expect(n.paginas).toHaveLength(1);
  });

  it("PATCH: 404 fora das bases, 400 corpo inválido, 200 com a tarefa", async () => {
    const p = paginaFicticia({ base: "administrativas", titulo: "x", inicio: "2026-12-11T09:00:00-03:00", status: "A fazer" });
    n.paginas.push(p);
    expect((await patch("nao-existe", { acao: "confirmar" })).status).toBe(404);
    expect((await patch("a.b", { acao: "confirmar" })).status).toBe(404);
    for (const corpo of [{}, { acao: "apagar" }, { acao: "mover", inicio: "x", duracao: 30 }, { acao: "concluir", tempoReal: -1 }, { acao: "concluir", tempoReal: 10, resultado: "Ótimo" }, { acao: "concluir", tempoReal: 10, terminou: "25:00" }, { acao: "concluir", tempoReal: 10, fvs: 3, autor: "Ana" }, { acao: "concluir", tempoReal: 10, fvs: 1 }])
      expect((await patch(p.id, corpo)).status, JSON.stringify(corpo)).toBe(400);
    const r = await patch(p.id, { acao: "confirmar" });
    expect(r.status).toBe(200);
    expect((await r.json()).tarefa.status).toBe("Agendada");
  });

  it("specs/010: POST grava a ligação; GET /sugestoes só para o dono", async () => {
    const r = await post({ id: ID, texto: "FVS de Alvenaria no Bloco 3", base: "fiscalizacoes", ligacao: { celula: { bloco: 3, pavimento: "3º pav.", servico: "Alvenaria" } } });
    expect((await r.json()).situacao).toBe("criada");
    expect((await get("?de=2026-12-10&ate=2026-12-12").then((x) => x.json())).tarefas[0].ligacao).toEqual({ celula: { bloco: 3, pavimento: "3º pav.", servico: "Alvenaria" } });
    expect((await SUGESTOES(requisicao("/api/agenda/sugestoes", { cookie: await cookie("equipe") }))).status).toBe(403);
    const s = await SUGESTOES(requisicao("/api/agenda/sugestoes", { cookie: await cookie("dono") }));
    expect(await s.json()).toEqual({ ncs: [], fvs: [] });
  });
});
