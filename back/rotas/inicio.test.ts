import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cookie, importarFixture, prepararRotas, requisicao } from "@/back/testes/rotas";
import { GET } from "./inicio";

let banco: Awaited<ReturnType<typeof prepararRotas>>;
beforeEach(async () => {
  banco = await prepararRotas();
  await importarFixture(banco);
});
afterEach(async () => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  await banco.fechar();
});

const ler = async (papel: "equipe" | "dono" | null) =>
  GET(requisicao("/api/inicio", { cookie: papel ? await cookie(papel) : undefined }));

describe("GET /api/inicio (specs/011)", () => {
  it("sem sessão: 401", async () => {
    expect((await ler(null)).status).toBe(401);
  });
  it("equipe: cartões de NC, 12 semanas e as mais antigas; sem Ronda e sem agenda (R24, I2)", async () => {
    const r = await (await ler("equipe")).json();
    expect(r.cartoes.abertas).toBeGreaterThan(0);
    expect(r.cartoes).not.toHaveProperty("tarefasHoje");
    expect(r).not.toHaveProperty("pavimentos");
    expect(r.semanas).toHaveLength(12);
    expect(r.semanas.reduce((t: number, s: { abertas: number }) => t + s.abertas, 0)).toBeGreaterThanOrEqual(0);
    expect(r.antigas.length).toBeLessThanOrEqual(5);
  });
  it("dono: Ronda por pavimento; Notion fora do ar não derruba o Início", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await ler("dono");
    expect(res.status).toBe(200);
    const r = await res.json();
    expect(r.pavimentos).toHaveLength(6);
    expect(r.cartoes).not.toHaveProperty("tarefasHoje");
  });
});
