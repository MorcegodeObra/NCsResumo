import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cookie, prepararRotas, requisicao } from "@/back/testes/rotas";
import { ServicoPessoas } from "@/back/servidor/servicos/ServicoPessoas";
import { DELETE, GET, POST } from "./sessao";
import { PUT } from "./sessaoSenha";
import { GET as LISTAR, POST as CADASTRAR } from "./pessoas";
import { PATCH } from "./pessoa";

let banco: Awaited<ReturnType<typeof prepararRotas>>;
beforeEach(async () => {
  banco = await prepararRotas();
  await new ServicoPessoas(banco).cadastrar({ id: 1, nome: "Dono", papel: "dono" }, { nome: "Ana", email: "ana@exemplo.test", papel: "equipe", senha: "senha-da-ana" });
});
afterEach(async () => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  await banco.fechar();
});

const cookieDe = (r: Response) => r.headers.get("set-cookie") ?? "";
const entrar = (corpo: unknown) => POST(requisicao("/api/sessao", { method: "POST", corpo }));
const ctx = (id: number | string) => ({ params: Promise.resolve({ id: String(id) }) });

describe("POST /api/sessao (specs/011)", () => {
  it("e-mail e senha certos: nome, papel e cookie HttpOnly/Secure/SameSite=Lax de 12 h", async () => {
    const r = await entrar({ email: "ANA@exemplo.test", senha: "senha-da-ana" });
    expect([r.status, await r.json()]).toEqual([200, { nome: "Ana", papel: "equipe" }]);
    const c = cookieDe(r);
    expect(c).toMatch(/^sessao=\d+\.\d+\.\d+\./);
    expect(c).toMatch(/HttpOnly/i);
    expect(c).toMatch(/Secure/i);
    expect(c).toMatch(/SameSite=Lax/i);
    expect(c).toMatch(/Max-Age=43200/);
  });
  it("senha errada e e-mail inexistente: 401 igual, sem cookie (E2)", async () => {
    for (const corpo of [{ email: "ana@exemplo.test", senha: "errada!!" }, { email: "zé@exemplo.test", senha: "errada!!" }]) {
      const r = await entrar(corpo);
      expect([r.status, await r.json()]).toEqual([401, { erro: "E-mail ou senha incorretos." }]);
      expect(cookieDe(r)).toBe("");
    }
  });
  it("corpo inválido: 400; sem segredo: 500", async () => {
    expect((await POST(requisicao("/api/sessao", { method: "POST", texto: "{" }))).status).toBe(400);
    vi.stubEnv("SEGREDO_SESSAO", "");
    expect((await entrar({ email: "ana@exemplo.test", senha: "senha-da-ana" })).status).toBe(500);
  });
});

describe("GET e DELETE /api/sessao", () => {
  it("GET sem cookie: 401; com cookie: nome e papel; cookie antigo: 401", async () => {
    expect((await GET(requisicao("/api/sessao"))).status).toBe(401);
    expect((await GET(requisicao("/api/sessao", { cookie: "sessao=dono.9999999999.abc" }))).status).toBe(401);
    const login = await entrar({ email: "ana@exemplo.test", senha: "senha-da-ana" });
    const r = await GET(requisicao("/api/sessao", { cookie: cookieDe(login).split(";")[0] }));
    expect([r.status, await r.json()]).toEqual([200, { nome: "Ana", papel: "equipe" }]);
  });
  it("DELETE apaga o cookie", async () => {
    const r = await DELETE();
    expect(cookieDe(r)).toMatch(/sessao=;/);
    expect(cookieDe(r)).toMatch(/Max-Age=0|Expires=Thu, 01 Jan 1970/i);
  });
});

describe("PUT /api/sessao/senha (R10)", () => {
  it("troca e devolve cookie novo; o antigo deixa de valer", async () => {
    const antigo = cookieDe(await entrar({ email: "ana@exemplo.test", senha: "senha-da-ana" })).split(";")[0];
    const r = await PUT(requisicao("/api/sessao/senha", { method: "PUT", corpo: { atual: "senha-da-ana", nova: "senha-nova-1" }, cookie: antigo }));
    expect(r.status).toBe(200);
    expect((await GET(requisicao("/api/sessao", { cookie: antigo }))).status).toBe(401);
    expect((await GET(requisicao("/api/sessao", { cookie: cookieDe(r).split(";")[0] }))).status).toBe(200);
  });
});

describe("/api/pessoas (R4, E5, E6, E7)", () => {
  it("equipe recebe 403; dono lista, cadastra e desativa; a desativada perde a sessão", async () => {
    const ana = cookieDe(await entrar({ email: "ana@exemplo.test", senha: "senha-da-ana" })).split(";")[0];
    expect((await LISTAR(requisicao("/api/pessoas", { cookie: ana }))).status).toBe(403);
    const dono = await cookie("dono");
    const novo = await CADASTRAR(requisicao("/api/pessoas", { method: "POST", cookie: dono, corpo: { nome: "Bia", email: "bia@exemplo.test", papel: "equipe", senha: "senha-da-bia" } }));
    expect((await novo.json()).pessoa).toMatchObject({ nome: "Bia", ativa: true });
    const lista = (await (await LISTAR(requisicao("/api/pessoas", { cookie: dono }))).json()).pessoas;
    const idAna = lista.find((p: { nome: string }) => p.nome === "Ana").id;
    const r = await PATCH(requisicao(`/api/pessoas/${idAna}`, { method: "PATCH", cookie: dono, corpo: { ativa: false } }), ctx(idAna));
    expect((await r.json()).pessoa.ativa).toBe(false);
    expect((await GET(requisicao("/api/sessao", { cookie: ana }))).status).toBe(401);
  });
  it("id inválido: 404", async () => {
    const dono = await cookie("dono");
    expect((await PATCH(requisicao("/api/pessoas/x", { method: "PATCH", cookie: dono, corpo: {} }), ctx("x"))).status).toBe(404);
  });
});
