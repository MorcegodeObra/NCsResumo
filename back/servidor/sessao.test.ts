import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ErroHttp } from "./http";
import { criarCookie, DURACAO_SESSAO_S, exigirPapel, lerSessao } from "./sessao";

const SEGREDO = "s".repeat(40);
beforeEach(() => vi.stubEnv("SEGREDO_SESSAO", SEGREDO));
afterEach(() => vi.unstubAllEnvs());

const statusDe = (f: () => unknown) => {
  try {
    f();
  } catch (e) {
    if (e instanceof ErroHttp) return e.status;
    throw e;
  }
  return 200;
};

describe("cookie assinado com a pessoa (specs/011)", () => {
  it("leva id e versão e dura 12 h", () => {
    expect(DURACAO_SESSAO_S).toBe(12 * 3600);
    const agora = Date.now();
    const c = criarCookie({ id: 7, versao: 3 }, agora);
    expect(lerSessao(c, agora + 11 * 3600_000)).toEqual({ id: 7, versao: 3 });
    expect(lerSessao(c, agora + 12 * 3600_000 + 1000)).toBeNull();
  });
  it("assinatura adulterada, id trocado ou lixo são recusados", () => {
    const c = criarCookie({ id: 7, versao: 1 });
    expect(lerSessao(c.replace(/.$/, (x) => (x === "a" ? "b" : "a")))).toBeNull();
    expect(lerSessao(c.replace(/^7\./, "8."))).toBeNull();
    expect(lerSessao("lixo")).toBeNull();
    expect(lerSessao(undefined)).toBeNull();
  });
  it("cookie antigo (papel.exp.assinatura) é recusado", () => {
    expect(lerSessao("dono.9999999999.abc")).toBeNull();
  });
  it("outro segredo ou segredo curto: recusa", () => {
    const c = criarCookie({ id: 1, versao: 1 });
    vi.stubEnv("SEGREDO_SESSAO", "t".repeat(40));
    expect(lerSessao(c)).toBeNull();
    vi.stubEnv("SEGREDO_SESSAO", "curto");
    expect(lerSessao(c)).toBeNull();
    expect(() => criarCookie({ id: 1, versao: 1 })).toThrow("Acesso não configurado no servidor.");
  });
});

describe("exigirPapel", () => {
  const ana = { id: 2, nome: "Ana", papel: "equipe" as const };
  const dono = { id: 1, nome: "Dono", papel: "dono" as const };
  it("sem pessoa → 401; equipe em rota do dono → 403; dono passa em tudo", () => {
    expect(statusDe(() => exigirPapel(null, "equipe"))).toBe(401);
    expect(exigirPapel(ana, "equipe")).toBe(ana);
    expect(statusDe(() => exigirPapel(ana, "dono"))).toBe(403);
    expect(exigirPapel(dono, "dono")).toBe(dono);
  });
  it("coordenador passa onde a equipe passa e nas rotas de coordenador; não nas do dono", () => {
    const caio = { id: 3, nome: "Caio", papel: "coordenador" as const };
    expect(exigirPapel(caio, "equipe")).toBe(caio);
    expect(exigirPapel(caio, "coordenador")).toBe(caio);
    expect(exigirPapel(dono, "coordenador")).toBe(dono);
    expect(statusDe(() => exigirPapel(caio, "dono"))).toBe(403);
    expect(statusDe(() => exigirPapel(ana, "coordenador"))).toBe(403);
  });
});
