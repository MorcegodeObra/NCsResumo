import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { bancoDeTeste } from "@/back/testes/banco";
import { notionFicticio } from "@/back/testes/notion";
import { gerarXlsx } from "@/compartilhado/testes/planilha";
import { lerPlanilha } from "@/front/planilha/ler";
import { importar as lerCarga } from "@/front/planilha/importar";
import { importar } from "@/back/testes/servicos";
import { AgendaNotion } from "../agenda/AgendaNotion";
import { LeituraPacotes } from "../pacotes/LeituraPacotes";
import { ServicoAgenda } from "./ServicoAgenda";
import { ServicoLigacoes } from "./ServicoLigacoes";
import { ServicoRonda } from "./ServicoRonda";

const AGORA = Date.parse("2026-12-10T10:30:00-03:00");
const CELULA = { bloco: 3, pavimento: "3º pav.", servico: "Alvenaria" };
let banco: Awaited<ReturnType<typeof bancoDeTeste>>;
let n: ReturnType<typeof notionFicticio>;
let ronda: ServicoRonda;
let s: ServicoLigacoes;
let seq = 0;
const id = () => `00000000-0000-4000-8000-${String(++seq).padStart(12, "0")}`;

beforeEach(async () => {
  banco = await bancoDeTeste();
  n = notionFicticio();
  const repo = new AgendaNotion((...a) => n.fetch(...a), () => "tk", async () => {});
  ronda = new ServicoRonda(banco);
  s = new ServicoLigacoes(banco, new ServicoAgenda(banco, repo, () => AGORA), repo, ronda, new LeituraPacotes(banco));
  await importar(banco, "Ana", lerCarga(lerPlanilha(gerarXlsx())));
  await ronda.mudar("Ana", CELULA, "obra", 2); // vira sugestão de FVS
});
afterEach(() => banco.fechar());

const agendar = async (texto: string, ligacao: object) => {
  const r = await s.lancar({ id: id(), texto, base: "fiscalizacoes", ligacao });
  if (r.situacao !== "criada") throw new Error(r.situacao);
  return r.tarefa;
};
const fvsSugeridas = async () => (await s.sugestoes()).fvs.map((x) => x.ligacao.celula);

describe("ServicoLigacoes (specs/010)", () => {
  it("R6: sugere as NCs dos cards e a FVS da obra pronta", async () => {
    const r = await s.sugestoes();
    expect(r.ncs.map((x) => x.ligacao.codigos)).toEqual([["100002"], ["100001"]]) // pelo prazo mais próximo;
    expect(await fvsSugeridas()).toEqual([CELULA]);
  });

  it("cada sugestão traz o tempo previsto: a média das parecidas já lançadas ou o tempo base", async () => {
    const [antes] = (await s.sugestoes()).fvs;
    expect(antes.previsao).toEqual({ duracao: expect.any(Number), vezes: 0 });
    await banco.consulta(
      "INSERT INTO agenda_lancamentos (id, titulo, base, inicio, fim, pagina_id) VALUES ($1, 'FVS Alvenaria · B5 2º pav', 'fiscalizacoes', '2026-12-01T08:00:00-03:00', '2026-12-01T08:40:00-03:00', 'p-x')",
      [id()],
    );
    expect((await s.sugestoes()).fvs[0].previsao).toEqual({ duracao: 40, vezes: 1 });
  });

  it("L5: agendada, a sugestão some e a tarefa traz a ligação; cancelar a traz de volta", async () => {
    const t = await agendar("FVS de Alvenaria no Bloco 3, 3º pav.", { celula: CELULA });
    expect(await fvsSugeridas()).toEqual([]);
    const [lida] = (await s.listar("2026-12-10", "2026-12-12")).filter((x) => x.pagina === t.pagina);
    expect(lida.ligacao).toEqual({ celula: CELULA });
    await s.mudar(t.pagina, { acao: "cancelar" });
    expect(await fvsSugeridas()).toEqual([CELULA]);
  });

  it("L4/R8: pacote com tarefa em aberto tira o grupo das sugestões de NC", async () => {
    await agendar("Verificar NCs do Bloco 1", { codigos: ["100001"] });
    expect((await s.sugestoes()).ncs.map((x) => x.ligacao.codigos)).toEqual([["100002"]]);
  });

  it("L6: concluir com FVS OK marca a Ronda com o autor e encerra a ligação", async () => {
    const t = await agendar("FVS de Alvenaria no Bloco 3, 3º pav.", { celula: CELULA });
    const r = await s.mudar(t.pagina, { acao: "concluir", tempoReal: 30, resultado: "Aprovado", fvs: 1, autor: "Ana" });
    expect(r).toMatchObject({ tarefa: { status: "Concluída" } });
    expect("ronda" in r).toBe(false);
    const c = (await ronda.listar()).find((x) => x.bloco === 3 && x.pavimento === "3º pav." && x.servico === "Alvenaria")!;
    expect(c.fvs).toBe(1);
    const [ev] = await banco.consulta<{ autor: string }>("SELECT autor FROM ronda_eventos WHERE campo = 'fvs'");
    expect(ev.autor).toBe("Ana");
    expect(await fvsSugeridas()).toEqual([]); // FVS OK: não é mais sugerida
  });

  it("R10: FVS só com ligação a uma célula; R11: concluir não muda as NCs", async () => {
    const t = await agendar("Verificar NCs do Bloco 1", { codigos: ["100001"] });
    await expect(s.mudar(t.pagina, { acao: "concluir", tempoReal: 30, resultado: "Aprovado", fvs: 1, autor: "Ana" })).rejects.toMatchObject({ status: 400 });
    await s.mudar(t.pagina, { acao: "concluir", tempoReal: 30, resultado: "Aprovado" });
    expect((await s.sugestoes()).ncs.map((x) => x.ligacao.codigos)).toEqual([["100002"], ["100001"]]) // pelo prazo mais próximo; // as NCs continuam
  });

  it("se a Ronda falha depois do Notion, a tarefa fica concluída e a resposta avisa", async () => {
    const t = await agendar("FVS de Alvenaria no Bloco 3, 3º pav.", { celula: CELULA });
    ronda.mudar = async () => { throw new Error("caiu"); };
    const r = await s.mudar(t.pagina, { acao: "concluir", tempoReal: 30, resultado: "Aprovado", fvs: 2, autor: "Ana" });
    expect(r).toMatchObject({ tarefa: { status: "Concluída" }, ronda: "falhou" });
  });

  it("L8: concluída direto no Notion, a ligação é encerrada ao pedir as sugestões", async () => {
    const t = await agendar("FVS de Alvenaria no Bloco 3, 3º pav.", { celula: CELULA });
    const pagina = n.paginas.find((p: any) => p.id === t.pagina);
    pagina.properties.Status.select = { name: "Concluída" };
    expect(await fvsSugeridas()).toEqual([CELULA]);
    const [l] = await banco.consulta<{ encerrada: boolean }>("SELECT encerrada_em IS NOT NULL AS encerrada FROM agenda_ligacoes");
    expect(l.encerrada).toBe(true);
  });

  it("pedido repetido com o mesmo id não duplica a ligação", async () => {
    const p = { id: id(), texto: "FVS de Alvenaria", base: "fiscalizacoes" as const, ligacao: { celula: CELULA } };
    await s.lancar(p);
    await s.lancar(p);
    expect(await banco.consulta("SELECT * FROM agenda_ligacoes")).toHaveLength(1);
  });
});
