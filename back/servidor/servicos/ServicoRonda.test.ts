import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { bancoDeTeste } from "@/back/testes/banco";
import { ServicoRonda } from "./ServicoRonda";

const ALV = { bloco: 1, pavimento: "2º pav.", servico: "Execução de alvenaria - 15cm pavto tipo" };
let banco: Awaited<ReturnType<typeof bancoDeTeste>>;
let s: ServicoRonda;
beforeEach(async () => {
  banco = await bancoDeTeste();
  s = new ServicoRonda(banco);
});
afterEach(() => banco.fechar());
const eventos = () => banco.consulta<any>("SELECT campo, antes, depois, autor FROM ronda_eventos ORDER BY id");

describe("ServicoRonda", () => {
  it("lista sempre as 1.224 células; a que falta no banco vem zerada", async () => {
    const cs = await s.listar();
    expect(cs).toHaveLength(1224);
    expect(cs[0]).toEqual({ bloco: 1, pavimento: "Radier", servico: "Concretagem de radier", obra: 0, fvs: 0, fiscalizacao: 0, naoConformes: 0, mudouEm: null });
  });

  it("R8: muda um campo, com evento de quem, antes e depois; o mesmo valor não gera evento", async () => {
    const c = await s.mudar("Ana", ALV, "obra", 2);
    expect(c).toMatchObject({ ...ALV, obra: 2, fvs: 0, mudouEm: expect.any(String) });
    expect(await s.mudar("Ana", ALV, "obra", 2)).toEqual(c);
    expect(await eventos()).toEqual([{ campo: "obra", antes: 0, depois: 2, autor: "Ana" }]);
    expect((await s.listar()).find((x) => x.bloco === 1 && x.pavimento === "2º pav." && x.servico === ALV.servico)).toEqual(c);
  });

  it("R3: entrar em não conforme soma 1 ao contador, até 9; obra pronta não conta", async () => {
    await s.mudar("Ana", ALV, "obra", 2);
    for (let i = 0; i < 6; i++) {
      await s.mudar("Ana", ALV, "fvs", 2);
      await s.mudar("Ana", ALV, "fiscalizacao", 2);
      await s.mudar("Ana", ALV, "fvs", 0);
      await s.mudar("Ana", ALV, "fiscalizacao", 0);
    }
    expect((await s.mudar("Ana", ALV, "fvs", 1)).naoConformes).toBe(9);
  });

  it("R9: dois campos ao mesmo tempo não se atropelam", async () => {
    await Promise.all([s.mudar("Ana", ALV, "fvs", 1), s.mudar("Bia", ALV, "fiscalizacao", 1), s.mudar("Caio", ALV, "obra", 2)]);
    expect((await s.listar()).find((x) => x.bloco === 1 && x.pavimento === "2º pav." && x.servico === ALV.servico)).toMatchObject({ obra: 2, fvs: 1, fiscalizacao: 1 });
  });

  it("célula fora do catálogo: 404, sem gravar", async () => {
    await expect(s.mudar("Ana", { ...ALV, pavimento: "Radier" }, "obra", 1)).rejects.toMatchObject({ status: 404 });
    expect(await banco.consulta("SELECT * FROM ronda_celulas")).toEqual([]);
  });
});
