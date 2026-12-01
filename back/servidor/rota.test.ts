import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cookie, requisicao } from "@/back/testes/rotas";
import { ErroHttp } from "./http";
import { rota } from "./rota";

beforeEach(() => {
  vi.stubEnv("SENHA_EQUIPE", "senha-equipe");
  vi.stubEnv("SENHA_DONO", "senha-dono");
  vi.stubEnv("SEGREDO_SESSAO", "s".repeat(40));
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const ctx = { params: Promise.resolve({ codigo: "100001" }) };

describe("rota()", () => {
  it("exige o papel antes de rodar a rota", async () => {
    const fazer = vi.fn();
    const r = rota("dono", fazer);
    expect((await r(requisicao("/x"), ctx)).status).toBe(401);
    expect((await r(requisicao("/x", { cookie: await cookie("equipe") }), ctx)).status).toBe(403);
    expect(fazer).not.toHaveBeenCalled();
  });

  it("devolve o objeto como JSON 200 e lê código e corpo quando pedidos", async () => {
    const r = rota("equipe", async ({ papel, codigo, corpo }) => ({ papel, codigo: await codigo(), corpo: await corpo() }));
    const res = await r(requisicao("/x", { method: "PUT", corpo: { a: 1 }, cookie: await cookie("dono") }), ctx);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ papel: "dono", codigo: "100001", corpo: { a: 1 } });
  });

  it("ErroHttp vira a resposta com o status; outro erro vira 500 sem detalhe", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const c = await cookie("equipe");
    const http = rota("equipe", async () => {
      throw new ErroHttp(409, "Atualize a página.");
    });
    const res = await http(requisicao("/x", { cookie: c }), ctx);
    expect([res.status, await res.json()]).toEqual([409, { erro: "Atualize a página." }]);
    const outro = rota("equipe", async () => {
      throw new Error("segredo");
    });
    const r500 = await outro(requisicao("/x", { cookie: c }), ctx);
    expect([r500.status, await r500.json()]).toEqual([500, { erro: "Erro inesperado no servidor." }]);
  });

  it("não pede o banco se a rota não usa os serviços", async () => {
    vi.stubEnv("DATABASE_URL", "");
    const r = rota("equipe", async ({ papel }) => ({ papel }));
    expect((await r(requisicao("/x", { cookie: await cookie("equipe") }), ctx)).status).toBe(200);
  });
});
