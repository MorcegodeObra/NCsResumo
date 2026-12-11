import "server-only";
import { FECHADAS, type PedidoLancar, type PedidoMudar, type Proposta, type RespostaLancar, type Tarefa } from "@/compartilhado/agenda/tipos";
import { dataBR, dataHoraBR } from "@/compartilhado/dominio/datas";
import { conferir, encaixar, horarioReal, type Intervalo } from "@/back/dominio/agenda/encaixar";
import { DIA, deData, deIso, diaIso, paraIso } from "@/compartilhado/agenda/fuso";
import { interpretar } from "@/back/dominio/agenda/interpretar";
import { duracaoParecida } from "@/back/dominio/agenda/parecidas";
import { JORNADA } from "@/back/dominio/agenda/tempos";
import type { Banco, Consultor } from "../banco";
import { ErroHttp } from "../http";
import type { RepositorioAgenda } from "../agenda/RepositorioAgenda";

/** As últimas lançadas, com a duração em minutos (inclui as mudadas pelo Mover). */
const HISTORICO = "SELECT titulo, (extract(epoch FROM fim - inicio) / 60)::int AS duracao FROM agenda_lancamentos WHERE pagina_id IS NOT NULL ORDER BY em DESC LIMIT 300";
type Ocupado = Intervalo & { tarefa: Tarefa };
/** Só tarefa com hora ocupa; sem fim, ocupa 60 minutos (R9). Canceladas já não vêm do repositório. */
const ocupados = (ts: Tarefa[], fora?: string): Ocupado[] =>
  ts
    .filter((t) => t.inicio?.includes("T") && t.pagina !== fora)
    .map((t) => ({ inicio: deIso(t.inicio!), fim: t.fim?.includes("T") ? deIso(t.fim) : deIso(t.inicio!) + 60, tarefa: t }));

/** Agenda do dono no Notion (specs/008). O Postgres guarda só o controle de envio (Princípio V, e). */
export class ServicoAgenda {
  constructor(
    private readonly banco: Banco,
    private readonly agenda: RepositorioAgenda,
    private readonly agora: () => number = Date.now,
  ) {}

  listar(de: string, ate: string): Promise<Tarefa[]> {
    return this.agenda.listar(de, ate);
  }

  /** Lança uma vez por `id`: repetir devolve a mesma tarefa (R6). Pedidos simultâneos são serializados. */
  async lancar(p: PedidoLancar): Promise<RespostaLancar> {
    let falha: unknown;
    let parecidas: number | undefined;
    const r = await this.banco.transacao(async (tx) => {
      await tx.consulta("SELECT pg_advisory_xact_lock(42420002)");
      const [linha] = await tx.consulta<any>("SELECT titulo, base, inicio, fim, pagina_id FROM agenda_lancamentos WHERE id = $1", [p.id]);
      if (linha?.pagina_id) {
        const t = await this.agenda.buscar(linha.pagina_id);
        if (!t) throw new ErroHttp(404, "A tarefa não está mais no Notion.");
        return { situacao: "criada", tarefa: t } as RespostaLancar;
      }
      let proposta: Proposta;
      if (linha) {
        proposta = { titulo: linha.titulo, base: linha.base, inicio: paraIso(deData(linha.inicio)), fim: paraIso(deData(linha.fim)), duracao: 0 };
        proposta.duracao = deIso(proposta.fim) - deIso(proposta.inicio);
        const dia = proposta.inicio.slice(0, 10);
        const ja = (await this.agenda.listar(dia, dia)).find((t) => t.titulo === proposta.titulo && t.inicio && Date.parse(t.inicio) === Date.parse(proposta.inicio));
        if (ja) {
          await this.gravarPagina(tx, p.id, ja.pagina);
          return { situacao: "criada", tarefa: ja } as RespostaLancar;
        }
      } else {
        const r = await this.propor(p, tx);
        parecidas = r.parecidas;
        if (!("proposta" in r) || (r.situacao !== "ok" && !p.confirmarConflito)) return r.resposta;
        proposta = r.proposta!;
        await tx.consulta("INSERT INTO agenda_lancamentos (id, titulo, base, inicio, fim) VALUES ($1, $2, $3, $4, $5)", [
          p.id, proposta.titulo, proposta.base, proposta.inicio, proposta.fim,
        ]);
      }
      try {
        const t = await this.agenda.criar({ ...proposta, status: "A fazer" });
        await this.gravarPagina(tx, p.id, t.pagina);
        return { situacao: "criada", tarefa: t, ...(parecidas ? { parecidas } : {}) } as RespostaLancar;
      } catch (e) {
        falha = e; // a linha precisa sobreviver à falha do Notion: confirma a transação e lança depois
        return null;
      }
    });
    if (falha) throw falha;
    return r!;
  }

  private gravarPagina(tx: Consultor, id: string, pagina: string) {
    return tx.consulta("UPDATE agenda_lancamentos SET pagina_id = $2 WHERE id = $1", [id, pagina]);
  }

  /** Entende o texto e acha o horário, sem gravar. A duração: Alterar, dita, parecidas já lançadas, tabela. */
  private async propor(p: PedidoLancar, tx: Consultor) {
    const agora = deData(this.agora());
    const e = interpretar(p.texto, agora);
    const base = p.base ?? e.base;
    const prevista = p.duracao === undefined && !e.duracaoDita ? duracaoParecida(e.titulo, await tx.consulta<any>(HISTORICO)) : null;
    const duracao = p.duracao ?? prevista?.duracao ?? e.duracao;
    const parecidas = prevista?.vezes;
    const dito = p.inicio ? deIso(p.inicio) : e.hora !== null ? e.dia! + e.hora : null;
    const aPartirDe = dito ?? (e.dia !== null ? Math.max(agora, e.dia + JORNADA.inicio) : agora);
    const ocup = ocupados(await this.agenda.listar(diaIso(aPartirDe), diaIso(aPartirDe + 31 * DIA)));
    const proposta = (inicio: number): Proposta => ({ titulo: e.titulo, base, inicio: paraIso(inicio), fim: paraIso(inicio + duracao), duracao });
    if (dito === null) {
      const enc = encaixar(duracao, ocup, aPartirDe);
      if (enc.situacao === "ok") return { situacao: "ok", proposta: proposta(enc.inicio), parecidas } as const;
      return { situacao: "nao", resposta: enc.situacao === "dividir" ? ({ situacao: "dividir", duracao } as const) : ({ situacao: "sem_espaco" } as const) };
    }
    return { ...this.conferido(dito, duracao, ocup, proposta(dito)), parecidas };
  }

  private conferido(inicio: number, duracao: number, ocup: Ocupado[], proposta: Proposta) {
    const c = conferir(inicio, duracao, ocup, deData(this.agora()));
    if (c.situacao === "dividir") return { situacao: "nao", resposta: { situacao: "dividir", duracao } as RespostaLancar };
    const resposta: RespostaLancar =
      c.situacao === "conflito" ? { situacao: "conflito", proposta, com: c.com.map((o) => o.tarefa) } : { situacao: "fora_da_jornada", proposta };
    return { situacao: c.situacao, proposta, resposta };
  }

  async mudar(pagina: string, p: PedidoMudar): Promise<{ tarefa: Tarefa } | RespostaLancar> {
    const t = await this.agenda.buscar(pagina);
    if (!t) throw new ErroHttp(404, "Tarefa não encontrada na agenda.");
    switch (p.acao) {
      case "confirmar":
        return { tarefa: await this.agenda.mudar(t, { status: "Agendada" }) };
      case "cancelar": {
        const estava = t.inicio ? (t.inicio.includes("T") ? dataHoraBR(t.inicio) : dataBR(t.inicio)) : "sem data";
        const nota = `Cancelada pelo App Obra em ${dataBR(new Date(this.agora()).toISOString())}; estava em ${estava}.`;
        return { tarefa: await this.agenda.mudar(t, { status: "Cancelada", inicio: null, observacoes: [t.observacoes, nota].filter(Boolean).join("\n") }) };
      }
      case "concluir": {
        if (t.base === "fiscalizacoes" && !p.resultado) throw new ErroHttp(400, "Informe o resultado da fiscalização.");
        const status = p.resultado === "Com ressalvas" ? "Com ressalvas" : "Concluída";
        const agora = deData(this.agora());
        const dia = diaIso(agora);
        const fims = (await this.agenda.listar(dia, dia)).filter((o) => o.pagina !== t.pagina && FECHADAS.includes(o.status) && o.fim?.includes("T")).map((o) => deIso(o.fim!));
        const h = horarioReal(agora, p.tempoReal, fims);
        return { tarefa: await this.agenda.mudar(t, { status, tempoReal: p.tempoReal, inicio: paraIso(h.inicio), fim: paraIso(h.fim), ...(t.base === "fiscalizacoes" ? { resultado: p.resultado } : {}) }) };
      }
      case "mover": {
        const inicio = deIso(p.inicio);
        const dia = diaIso(inicio);
        const c = this.conferido(inicio, p.duracao, ocupados(await this.agenda.listar(dia, dia), t.pagina), {
          titulo: t.titulo, base: t.base, inicio: paraIso(inicio), fim: paraIso(inicio + p.duracao), duracao: p.duracao,
        });
        if (c.situacao !== "ok" && (!p.confirmarConflito || c.situacao === "nao")) return c.resposta;
        const tarefa = await this.agenda.mudar(t, { inicio: c.proposta!.inicio, fim: c.proposta!.fim, duracao: p.duracao });
        // o horário corrigido ensina a duração das próximas parecidas
        await this.banco.consulta("UPDATE agenda_lancamentos SET inicio = $2, fim = $3 WHERE pagina_id = $1", [t.pagina, c.proposta!.inicio, c.proposta!.fim]);
        return { situacao: "movida", tarefa };
      }
    }
  }
}
