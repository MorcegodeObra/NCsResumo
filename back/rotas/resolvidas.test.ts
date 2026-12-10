import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cookie, prepararRotas, requisicao } from "@/back/testes/rotas";
import { concluir, importar, marcar } from "@/back/testes/servicos";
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

/** Todas as NCs do 100001 aprovadas pela planilha: o pacote continua nela, mas fica concluído. */
const tudoAprovado = (): CargaImportacao => {
  const c = dia1();
  return { ...c, ncs: c.ncs.map((n) => (n.codigoPacote === "100001" ? { ...n, situacaoItem: "APROVADA", ultimaInspecao: "2026-10-20T08:00:00" } : n)) };
};
const codigos = async (papel: "equipe" | "dono" = "equipe") => (await listar(papel)).map((p: any) => p.codigo);

describe("GET /api/pacotes/resolvidas (R23)", () => {
  it("401 sem sessão", async () => {
    expect((await GET(requisicao("/api/pacotes/resolvidas"))).status).toBe(401);
  });

  it("só pacotes inteiros concluídos desde a penúltima importação, até a próxima", async () => {
    await importar(banco, "Maria", dia1());
    await marcar(banco, "100002", "Ana", ["9102"]); // NC marcada sozinha não conclui o pacote
    await importar(banco, "Maria", dia2()); // 100001 ainda tem NC; 100002 saiu da planilha
    const r = await listar();
    expect(r).toEqual([{ codigo: "100002", tarefa: expect.any(String), bloco: "Bloco 2", pavimento: expect.any(String) }]);
    await importar(banco, "Maria", dia2());
    expect(await codigos()).toEqual([]);
  });

  it("pacote com todas as NCs aprovadas pela planilha entra; concluído pelo dono também", async () => {
    await importar(banco, "Maria", dia1());
    await importar(banco, "Maria", tudoAprovado());
    expect(await codigos()).toEqual(["100001"]);
    await marcar(banco, "100002", "Ana", ["9102", "9103", "9104"]);
    await concluir(banco, "100002");
    expect(await codigos("dono")).toEqual(["100002", "100001"]);
  });
});
