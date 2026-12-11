import "server-only";
import { FECHADAS, type Sugestao, type Ligacao, type PedidoLancar, type PedidoMudar, type RespostaLancar, type Sugestoes, type Tarefa } from "@/compartilhado/agenda/tipos";
import { sugerir } from "@/back/dominio/sugestoes";
import { interpretar } from "@/back/dominio/agenda/interpretar";
import { duracaoParecida } from "@/back/dominio/agenda/parecidas";
import { deData } from "@/compartilhado/agenda/fuso";
import type { Banco } from "../banco";
import { ErroHttp } from "../http";
import type { RepositorioAgenda } from "../agenda/RepositorioAgenda";
import type { LeituraPacotes } from "../pacotes/LeituraPacotes";
import { HISTORICO, type ServicoAgenda } from "./ServicoAgenda";
import type { ServicoRonda } from "./ServicoRonda";

type Linha = { pagina_id: string; bloco: number | null; pavimento: string | null; servico: string | null; codigos: string[] };
const paraLigacao = (l: Linha): Ligacao =>
  l.servico ? { celula: { bloco: l.bloco!, pavimento: l.pavimento!, servico: l.servico } } : { codigos: l.codigos };
const ABERTAS = "SELECT pagina_id, bloco, pavimento, servico, codigos FROM agenda_ligacoes WHERE encerrada_em IS NULL";
const REAVALIAR = 10; // páginas lidas no Notion por vez (plan.md)

/**
 * A agenda ligada à Ronda e às NCs (specs/010, Princípio V g). Envolve o ServicoAgenda: grava a ligação ao lançar,
 * encerra ao concluir ou cancelar e marca a FVS da célula. Nunca muda NC (R11).
 */
export class ServicoLigacoes {
  constructor(
    private readonly banco: Banco,
    private readonly agenda: ServicoAgenda,
    private readonly notion: RepositorioAgenda,
    private readonly ronda: Pick<ServicoRonda, "listar" | "mudar">,
    private readonly leitura: LeituraPacotes,
  ) {}

  async lancar(p: PedidoLancar): Promise<RespostaLancar> {
    const r = await this.agenda.lancar(p);
    if (r.situacao === "criada" && p.ligacao) {
      const c = p.ligacao.celula;
      await this.banco.consulta(
        "INSERT INTO agenda_ligacoes (pagina_id, bloco, pavimento, servico, codigos) VALUES ($1, $2, $3, $4, $5::text[]) ON CONFLICT DO NOTHING",
        [r.tarefa.pagina, c?.bloco ?? null, c?.pavimento ?? null, c?.servico ?? null, p.ligacao.codigos ?? []],
      );
    }
    return r;
  }

  /** As tarefas com a ligação das que estão em aberto; as que vieram fechadas encerram a sua (L8). */
  async listar(de: string, ate: string): Promise<Tarefa[]> {
    const tarefas = await this.agenda.listar(de, ate);
    const abertas = new Map((await this.banco.consulta<Linha>(ABERTAS)).map((l) => [l.pagina_id, paraLigacao(l)]));
    for (const t of tarefas.filter((t) => abertas.has(t.pagina) && FECHADAS.includes(t.status))) {
      await this.encerrar(t.pagina);
      abertas.delete(t.pagina);
    }
    return tarefas.map((t) => (abertas.has(t.pagina) ? { ...t, ligacao: abertas.get(t.pagina) } : t));
  }

  async mudar(pagina: string, p: PedidoMudar): Promise<Awaited<ReturnType<ServicoAgenda["mudar"]>> & { ronda?: "falhou" }> {
    const [linha] = await this.banco.consulta<Linha>(`${ABERTAS} AND pagina_id = $1`, [pagina]);
    const celula = linha?.servico ? paraLigacao(linha).celula! : null;
    const fvs = p.acao === "concluir" ? p.fvs : undefined;
    if (fvs && !celula) throw new ErroHttp(400, "Esta tarefa não está ligada a uma célula da Ronda.");
    const r = await this.agenda.mudar(pagina, p);
    if (!("tarefa" in r) || (p.acao !== "concluir" && p.acao !== "cancelar")) return r;
    if (linha) await this.encerrar(pagina);
    if (!fvs) return r;
    // O Notion já foi gravado: se a Ronda falhar, a tarefa continua concluída e a tela pede para marcar à mão.
    try {
      await this.ronda.mudar((p as { autor?: string }).autor!, celula!, "fvs", fvs);
      return r;
    } catch {
      return { ...r, ronda: "falhou" };
    }
  }

  /** Reavalia no Notion as ligações em aberto mais antigas e sugere o que falta agendar (R6, R8). */
  async sugestoes(): Promise<Sugestoes> {
    const velhas = await this.banco.consulta<{ pagina_id: string }>(
      `SELECT pagina_id FROM agenda_ligacoes WHERE encerrada_em IS NULL ORDER BY em LIMIT ${REAVALIAR}`,
    );
    for (const { pagina_id } of velhas) {
      const t = await this.notion.buscar(pagina_id);
      if (!t || FECHADAS.includes(t.status)) await this.encerrar(pagina_id);
    }
    const abertas = (await this.banco.consulta<Linha>(ABERTAS)).map(paraLigacao);
    const { ncs, fvs } = sugerir(await this.leitura.listar(), await this.ronda.listar(), abertas);
    // Tempo previsto como no Lançar: a mediana das parecidas já lançadas ou, sem nenhuma, o tempo base.
    const historico = await this.banco.consulta<{ titulo: string; duracao: number }>(HISTORICO);
    const agora = deData(Date.now());
    const prever = (s: Sugestao): Sugestao => {
      const e = interpretar(s.texto, agora);
      const p = duracaoParecida(e.titulo, historico);
      return { ...s, previsao: p ?? { duracao: e.duracao, vezes: 0 } };
    };
    return { ncs: ncs.map(prever), fvs: fvs.map(prever) };
  }

  private encerrar(pagina: string) {
    return this.banco.consulta("UPDATE agenda_ligacoes SET encerrada_em = now() WHERE pagina_id = $1 AND encerrada_em IS NULL", [pagina]);
  }
}
