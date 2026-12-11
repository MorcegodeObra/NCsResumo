import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cookie, prepararRotas, requisicao } from "@/back/testes/rotas";
import { GET } from "./ronda";
import { PUT } from "./rondaCelula";

let banco: Awaited<ReturnType<typeof prepararRotas>>;
beforeEach(async () => (banco = await prepararRotas()));
afterEach(async () => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  await banco.fechar();
});

type Papel = "equipe" | "dono" | null;
const get = async (papel: Papel = "dono") => GET(requisicao("/api/ronda", { cookie: papel ? await cookie(papel) : undefined }));
const put = async (corpo: unknown, papel: Papel = "dono") =>
  PUT(requisicao("/api/ronda/celula", { method: "PUT", corpo, cookie: papel ? await cookie(papel) : undefined }));
const OK = { autor: "Ana", bloco: 1, pavimento: "2º pav.", servico: "Execução de alvenaria - 15cm pavto tipo", campo: "obra", valor: 2 };

describe("/api/ronda", () => {
  it("C10: 401 sem sessão e 403 para a equipe, nas duas rotas", async () => {
    expect((await get(null)).status).toBe(401);
    expect((await put(OK, null)).status).toBe(401);
    expect((await get("equipe")).status).toBe(403);
    expect((await put(OK, "equipe")).status).toBe(403);
  });

  it("GET devolve as 1.224 células", async () => {
    const r = await get();
    expect(r.status).toBe(200);
    expect((await r.json()).celulas).toHaveLength(1224);
  });

  it.each([
    ["sem autor", { autor: "" }],
    ["bloco fora", { bloco: 25 }],
    ["bloco texto", { bloco: "1" }],
    ["campo desconhecido", { campo: "foto" }],
    ["valor fora", { valor: 3 }],
    ["pavimento não é texto", { pavimento: 2 }],
  ])("PUT 400: %s", async (_, troca) => {
    expect((await put({ ...OK, ...troca })).status).toBe(400);
  });

  it("PUT 404 fora do catálogo; 200 com a célula mudada", async () => {
    expect((await put({ ...OK, pavimento: "Radier" })).status).toBe(404);
    const r = await put(OK);
    expect(r.status).toBe(200);
    expect((await r.json()).celula).toMatchObject({ bloco: 1, obra: 2 });
  });
});
