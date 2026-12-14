import "server-only";
import { FECHADAS, type Tarefa } from "@/compartilhado/agenda/tipos";
import type { PacoteVisao } from "@/compartilhado/dominio/tipos";
import type { CelulaRonda } from "@/compartilhado/obra/tipos";
import { diaEmSP, resumoInicio, segunda, type RespostaInicio } from "@/back/dominio/inicio";
import type { Banco } from "../banco";
import { ISO_UTC } from "../pacotes/sql";

// Início conta pacotes, como a tela Cards: uma tarefa que abre muitas NCs é um pacote só. Abre no dia da primeira NC.
const ABERTAS = `
  SELECT to_char(min(coalesce(aberta_em, criada_em::date)), 'YYYY-MM-DD') AS dia FROM ncs
  GROUP BY codigo_pacote HAVING min(coalesce(aberta_em, criada_em::date)) >= $1::date`;
// Um pacote conta uma vez por semana, mesmo concluído pelo dono e depois pela planilha.
const PACOTES_CONCLUIDOS = `
  SELECT ${ISO_UTC("min(em)")} AS em FROM eventos
  WHERE em >= $1::date - interval '1 day' AND tipo IN ('pacote_saiu', 'pacote_concluido')
  GROUP BY codigo_pacote, date_trunc('week', em AT TIME ZONE 'America/Sao_Paulo')`;

/** Junta NCs, eventos, Ronda e agenda para o Início (specs/011 R20 a R24). Ronda e agenda só para o dono. */
export class ServicoInicio {
  constructor(
    private readonly banco: Banco,
    private readonly leitura: { listar(): Promise<PacoteVisao[]> },
    private readonly ronda: { listar(): Promise<CelulaRonda[]> },
    private readonly agenda: { listar(de: string, ate: string): Promise<Tarefa[]> },
  ) {}

  async resumo(dono: boolean, agora = Date.now()): Promise<RespostaInicio> {
    const hoje = diaEmSP(new Date(agora).toISOString());
    const desde = new Date(Date.parse(`${segunda(hoje)}T00:00:00Z`) - 11 * 7 * 864e5).toISOString().slice(0, 10);
    const [pacotes, abertas, pacotesConcluidos, celulas, tarefasHoje] = await Promise.all([
      this.leitura.listar(),
      this.banco.consulta<{ dia: string }>(ABERTAS, [desde]),
      this.banco.consulta<{ em: string }>(PACOTES_CONCLUIDOS, [desde]),
      dono ? this.ronda.listar() : undefined,
      dono ? this.tarefasDe(hoje) : undefined,
    ]);
    return resumoInicio({ pacotes, abertas: abertas.map((a) => a.dia),
      pacotesConcluidos: pacotesConcluidos.map((p) => p.em), celulas, tarefasHoje }, hoje);
  }

  /** Notion fora do ar não derruba o Início: o cartão some e a tela avisa. */
  private async tarefasDe(hoje: string) {
    try {
      const ts = (await this.agenda.listar(hoje, hoje)).filter((t) => t.status !== "Cancelada");
      return { total: ts.length, pendentes: ts.filter((t) => !FECHADAS.includes(t.status)).length };
    } catch (e) {
      console.error(e);
      return null;
    }
  }
}
