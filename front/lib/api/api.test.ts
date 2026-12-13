import { afterEach, describe, expect, it, vi } from "vitest";
import { agendaApi, ErroApi, http, importacaoApi, pacotesApi, rondaApi, sessaoApi } from ".";

const resposta = (status: number, corpo: unknown) =>
  new Response(JSON.stringify(corpo), { status, headers: { "content-type": "application/json" } });
const mockFetch = (...respostas: Response[]) => {
  const f = vi.fn();
  for (const r of respostas) f.mockResolvedValueOnce(r);
  vi.stubGlobal("fetch", f);
  return f;
};
afterEach(() => {
  vi.unstubAllGlobals();
  http.quandoSessaoExpirar(null);
});

describe("cliente da API", () => {
  it("entrar: POST /api/sessao com e-mail e senha em JSON", async () => {
    const f = mockFetch(resposta(200, { nome: "Ana", papel: "equipe" }));
    expect(await sessaoApi.entrar("ana@exemplo.test", "abc")).toEqual({ nome: "Ana", papel: "equipe" });
    const [url, init] = f.mock.calls[0];
    expect(url).toBe("/api/sessao");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual({ email: "ana@exemplo.test", senha: "abc" });
    expect(init.headers["content-type"]).toBe("application/json");
  });

  it("sair: DELETE /api/sessao", async () => {
    const f = mockFetch(resposta(200, { ok: true }));
    await sessaoApi.sair();
    expect(f.mock.calls[0][0]).toBe("/api/sessao");
    expect(f.mock.calls[0][1].method).toBe("DELETE");
  });

  it("atual: GET /api/sessao; 401 vira null", async () => {
    mockFetch(resposta(200, { nome: "Dono", papel: "dono" }), resposta(401, { erro: "Entre para continuar." }));
    expect(await sessaoApi.atual()).toEqual({ nome: "Dono", papel: "dono" });
    expect(await sessaoApi.atual()).toBeNull();
  });

  it("trocarSenha e pessoas: as rotas do contrato (specs/011)", async () => {
    const f = mockFetch(resposta(200, { ok: true }), resposta(200, { pessoas: [] }), resposta(200, { pessoa: { id: 2 } }), resposta(200, { pessoa: { id: 2 } }));
    await sessaoApi.trocarSenha("velha-123", "nova-1234");
    expect(await sessaoApi.pessoas()).toEqual([]);
    await sessaoApi.cadastrar({ nome: "Bia", email: "bia@exemplo.test", papel: "equipe", senha: "senha-da-bia" });
    await sessaoApi.mudar(2, { ativa: false });
    expect(f.mock.calls.map(([u, i]) => `${i?.method ?? "GET"} ${u}`)).toEqual([
      "PUT /api/sessao/senha", "GET /api/pessoas", "POST /api/pessoas", "PATCH /api/pessoas/2",
    ]);
    expect(JSON.parse(f.mock.calls[3][1].body)).toEqual({ ativa: false });
  });

  it("{ erro } vira ErroApi com status e a mensagem do servidor", async () => {
    mockFetch(resposta(401, { erro: "Senha incorreta." }));
    const e = (await sessaoApi.entrar("a@b.c", "x").catch((x) => x)) as ErroApi;
    expect(e).toBeInstanceOf(ErroApi);
    expect(e).toBeInstanceOf(Error);
    expect(e.status).toBe(401);
    expect(e.message).toBe("Senha incorreta.");
  });

  it("resposta sem JSON vira ErroApi com mensagem genérica", async () => {
    mockFetch(new Response("<html>", { status: 502 }));
    const e = (await sessaoApi.sair().catch((x) => x)) as ErroApi;
    expect(e).toBeInstanceOf(ErroApi);
    expect(e.status).toBe(502);
    expect(e.message).toMatch(/502/);
  });

  it("um 401 de chamada autenticada avisa a página que a sessão caiu (mas não no login)", async () => {
    const aviso = vi.fn();
    http.quandoSessaoExpirar(aviso);
    mockFetch(resposta(401, { erro: "Senha incorreta." }), resposta(401, { erro: "x" }));
    await sessaoApi.entrar("a@b.c", "x").catch(() => {});
    expect(aviso).not.toHaveBeenCalled();
    await sessaoApi.sair().catch(() => {});
    expect(aviso).toHaveBeenCalledTimes(1);
  });
});


describe("importação e kanban", () => {
  it("enviarImportacao: POST /api/importacoes com autor e carga; devolve as contagens", async () => {
    const contagens = { pacotes: 1, novos: 1, saidos: 0, voltaram: 0, ncs: 0, ncsNovas: 0, ncsMudaram: 0 };
    const f = mockFetch(resposta(200, { contagens }));
    const carga = { pacotes: [{ codigo: "1", tarefa: "", bloco: "", pavimento: "", equipes: "" }], ncs: [] };
    expect(await importacaoApi.enviar("Maria", carga)).toEqual(contagens);
    expect(f.mock.calls[0][0]).toBe("/api/importacoes");
    expect(f.mock.calls[0][1].method).toBe("POST");
    expect(JSON.parse(f.mock.calls[0][1].body)).toEqual({ autor: "Maria", ...carga });
  });

  it("listarPacotes: GET /api/pacotes", async () => {
    const f = mockFetch(resposta(200, { pacotes: [{ codigo: "1" }] }));
    expect(await pacotesApi.listar()).toEqual([{ codigo: "1" }]);
    expect(f.mock.calls[0][0]).toBe("/api/pacotes");
  });
});

describe("ações no pacote", () => {
  it.each([
    ["marcar", () => pacotesApi.marcar("100001", "Ana", ["1"]), "POST", "marcacoes", { autor: "Ana", ncs: ["1"] }],
    ["desmarcar", () => pacotesApi.desmarcar("100001", "Ana", ["1"]), "DELETE", "marcacoes", { autor: "Ana", ncs: ["1"] }],
    ["ajustar", () => pacotesApi.ajustar("100001", "Ana", { pacote: { equipes: "X" }, ncs: [] }), "PUT", "ajustes", { autor: "Ana", pacote: { equipes: "X" }, ncs: [] }],
    ["definirResolucao", () => pacotesApi.definirResolucao("100001", "refazer"), "PUT", "resolucao", { texto: "refazer" }],
  ] as const)("%s: devolve o pacote", async (_, acao, metodo, caminho, corpo) => {
    const f = mockFetch(resposta(200, { pacote: { codigo: "100001" } }));
    expect(await acao()).toEqual({ codigo: "100001" });
    const [url, init] = f.mock.calls[0];
    expect(url).toBe(`/api/pacotes/100001/${caminho}`);
    expect(init.method).toBe(metodo);
    expect(JSON.parse(init.body)).toEqual(corpo);
  });

  it("historico: GET, devolve os eventos", async () => {
    const f = mockFetch(resposta(200, { eventos: [{ tipo: "comentario" }] }));
    expect(await pacotesApi.historico("100001")).toEqual([{ tipo: "comentario" }]);
    expect(f.mock.calls[0][0]).toBe("/api/pacotes/100001/historico");
  });

  it("resumir: POST sem corpo, devolve o pacote e o aviso", async () => {
    const f = mockFetch(resposta(200, { pacote: { codigo: "1" }, aviso: "falhou" }));
    expect(await pacotesApi.resumir("1")).toEqual({ pacote: { codigo: "1" }, aviso: "falhou" });
    expect(f.mock.calls[0][0]).toBe("/api/pacotes/1/resumo");
    expect(f.mock.calls[0][1]).toMatchObject({ method: "POST", body: undefined });
  });

  it("excluir: DELETE no pacote", async () => {
    const f = mockFetch(resposta(200, { ok: true }));
    await pacotesApi.excluir("1");
    expect(f.mock.calls[0][0]).toBe("/api/pacotes/1");
    expect(f.mock.calls[0][1].method).toBe("DELETE");
  });

  it("arquivo do card e da NC, e urgência: rota, método e corpo", async () => {
    const ok = () => resposta(200, { pacote: { codigo: "1" } });
    const f = mockFetch(ok(), ok(), ok(), ok(), ok());
    await pacotesApi.arquivar("1");
    await pacotesApi.desarquivar("1");
    await pacotesApi.arquivarNc("1", "9001");
    await pacotesApi.desarquivarNc("1", "9001");
    await pacotesApi.definirUrgencia("1", true);
    expect(f.mock.calls.map(([url, init]) => `${init.method} ${url}`)).toEqual([
      "POST /api/pacotes/1/arquivo",
      "DELETE /api/pacotes/1/arquivo",
      "POST /api/pacotes/1/ncs/9001/arquivo",
      "DELETE /api/pacotes/1/ncs/9001/arquivo",
      "PUT /api/pacotes/1/urgencia",
    ]);
    expect(JSON.parse(f.mock.calls[4][1].body)).toEqual({ urgente: true });
  });
});

describe("ApiAgenda", () => {
  it("listar: GET /api/agenda com de e ate", async () => {
    const f = mockFetch(resposta(200, { tarefas: [{ titulo: "T" }] }));
    expect(await agendaApi.listar("2026-12-10", "2026-12-11")).toEqual([{ titulo: "T" }]);
    expect(f.mock.calls[0][0]).toBe("/api/agenda?de=2026-12-10&ate=2026-12-11");
  });

  it("lancar: POST com o pedido; devolve a situação", async () => {
    const f = mockFetch(resposta(200, { situacao: "conflito", proposta: {}, com: [] }));
    expect(await agendaApi.lancar({ id: "u", texto: "reunião às 14h" })).toMatchObject({ situacao: "conflito" });
    expect(f.mock.calls[0][0]).toBe("/api/agenda");
    expect(JSON.parse(f.mock.calls[0][1].body)).toEqual({ id: "u", texto: "reunião às 14h" });
  });

  it("mudar: PATCH /api/agenda/:pagina com a ação", async () => {
    const f = mockFetch(resposta(200, { tarefa: { status: "Agendada" } }));
    expect(await agendaApi.mudar("pag 1", { acao: "confirmar" })).toEqual({ tarefa: { status: "Agendada" } });
    expect(f.mock.calls[0][0]).toBe("/api/agenda/pag%201");
    expect(f.mock.calls[0][1].method).toBe("PATCH");
  });
});

describe("ApiRonda", () => {
  const local = { bloco: 1, pavimento: "Térreo", servico: "Execução de alvenaria - 15cm térreo" };
  it("listar: GET /api/ronda, devolve as células", async () => {
    const f = mockFetch(resposta(200, { celulas: [{ ...local, obra: 1 }] }));
    expect(await rondaApi.listar()).toEqual([{ ...local, obra: 1 }]);
    expect(f.mock.calls[0][0]).toBe("/api/ronda");
  });

  it("mudar: PUT /api/ronda/celula com autor, célula, campo e valor; devolve a célula", async () => {
    const f = mockFetch(resposta(200, { celula: { ...local, fvs: 2, naoConformes: 1 } }));
    expect(await rondaApi.mudar("Ana", local, "fvs", 2)).toMatchObject({ fvs: 2, naoConformes: 1 });
    expect(f.mock.calls[0][0]).toBe("/api/ronda/celula");
    expect(f.mock.calls[0][1].method).toBe("PUT");
    expect(JSON.parse(f.mock.calls[0][1].body)).toEqual({ autor: "Ana", ...local, campo: "fvs", valor: 2 });
  });
});
