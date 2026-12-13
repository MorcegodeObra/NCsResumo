import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cookie, prepararRotas, requisicao } from "@/back/testes/rotas";
import { ErroHttp } from "./http";
import { rota } from "./rota";

let banco: Awaited<ReturnType<typeof prepararRotas>>;
beforeEach(async () => {
  banco = await prepararRotas();
});
afterEach(async () => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  await banco.fechar();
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
    const r = rota("equipe", async ({ papel, quem, codigo, corpo }) => ({ papel, nome: quem.nome, codigo: await codigo(), corpo: await corpo() }));
    const res = await r(requisicao("/x", { method: "PUT", corpo: { a: 1 }, cookie: await cookie("dono") }), ctx);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ papel: "dono", nome: "Dono", codigo: "100001", corpo: { a: 1 } });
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

  it("sem cookie válido nem abre o banco (specs/011)", async () => {
    const mod = await import("@/back/servidor/banco");
    vi.mocked(mod.banco).mockClear();
    const r = rota("equipe", async ({ papel }) => ({ papel }));
    expect((await r(requisicao("/x", { cookie: "sessao=lixo" }), ctx)).status).toBe(401);
    expect(mod.banco).not.toHaveBeenCalled();
  });
});
