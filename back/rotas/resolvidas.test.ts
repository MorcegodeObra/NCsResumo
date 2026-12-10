import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cookie, prepararRotas, requisicao } from "@/back/testes/rotas";
import { concluir, desmarcar, importar, marcar } from "@/back/testes/servicos";
import { gerarXlsx } from "@/compartilhado/testes/planilha";
import { importar as lerCarga } from "@/front/planilha/importar";
import { lerPlanilha } from "@/front/planilha/ler";
import type { CargaImportacao } from "@/compartilhado/dominio/tipos";
import { GET } from "./resolvidas";

let banco: Awaited<ReturnType<typeof prepararRotas>>;
beforeEach(async () => (banco = await prepararRotas()));
afterEach(() => banco.fechar());

const dia1 = (): CargaImportacao => lerCarga(lerPlanilha(gerarXlsx()));
/** Dia 2: 9001 aprovada, 9002 com data de correção, pacote 100002 fora da planilha. */
const dia2 = (): CargaImportacao => {
  const c = dia1();
  return {
    pacotes: c.pacotes.filter((p) => p.codigo === "100001"),
    ncs: c.ncs
      .filter((n) => n.codigoPacote === "100001")
      .map((n) => (n.id === "9001" ? { ...n, situacaoItem: "APROVADA", ultimaInspecao: "2026-10-20T08:00:00" } : n.id === "9002" ? { ...n, dataCorrecao: "2026-10-19" } : n)),
  };
};
const listar = async (papel: "equipe" | "dono" = "equipe") => (await (await GET(requisicao("/api/pacotes/resolvidas", { cookie: await cookie(papel) }))).json()).pacotes;

describe("GET /api/pacotes/resolvidas (R23)", () => {
  it("401 sem sessão", async () => {
    expect((await GET(requisicao("/api/pacotes/resolvidas"))).status).toBe(401);
  });

  it("o que a planilha fechou e o que a equipe marcou desde a penúltima importação, até a próxima", async () => {
    await importar(banco, "Maria", dia1());
    await marcar(banco, "100002", "Ana", ["9102", "9103"]);
    await desmarcar(banco, "100002", "Ana", ["9103"]); // desmarcada não conta
    await importar(banco, "Maria", dia2());
    const r = await listar();
    expect(r.map((p: any) => [p.codigo, p.saiu, p.ncs.map((n: any) => [n.id, n.por]).sort()])).toEqual([
      ["100001", false, [["9001", "importação"], ["9002", "importação"]]],
      ["100002", true, [["9102", "Ana"]]],
    ]);
    expect(r[0]).toMatchObject({ bloco: "Bloco 1", ncs: expect.arrayContaining([expect.objectContaining({ id: "9001", descricao: "esquadro incompatível" })]) });
    await importar(banco, "Maria", dia2());
    expect(await listar()).toEqual([]);
  });

  it("card concluído pelo dono entra inteiro", async () => {
    await importar(banco, "Maria", dia1());
    await marcar(banco, "100002", "Ana", ["9102", "9103", "9104"]);
    await concluir(banco, "100002");
    expect((await listar("dono")).find((p: any) => p.codigo === "100002")).toMatchObject({ saiu: true });
  });
});
