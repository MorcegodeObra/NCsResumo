import "server-only";
import { FECHADAS, type Tarefa } from "@/compartilhado/agenda/tipos";
import type { PacoteVisao } from "@/compartilhado/dominio/tipos";
import type { CelulaRonda } from "@/compartilhado/obra/tipos";
import { diaEmSP, resumoInicio, segunda, type RespostaInicio } from "@/back/dominio/inicio";
import type { Banco } from "../banco";
import { ISO_UTC } from "../pacotes/sql";

// NC que entrou concluída não conta; a que concluiu pela planilha conta 1; card que saiu ou que o dono concluiu
// conta as NCs ainda reprovadas dele. shortcut: a NC concluída pelo dono e depois pela planilha conta duas vezes.
const CONCLUIDAS = `
  SELECT ${ISO_UTC("e.em")} AS em,
    CASE WHEN e.tipo = 'nc_situacao_mudou' THEN 1
         ELSE (SELECT count(*)::int FROM ncs n WHERE n.codigo_pacote = e.codigo_pacote AND n.situacao_item = 'REPROVADA') END AS n
  FROM eventos e
  WHERE e.em >= $1::date - interval '1 day'
    AND ((e.tipo = 'nc_situacao_mudou' AND e.detalhe->>'depois' = 'concluida') OR e.tipo IN ('pacote_saiu', 'pacote_concluido'))`;
const ABERTAS = `
  SELECT to_char(coalesce(aberta_em, criada_em::date), 'YYYY-MM-DD') AS dia FROM ncs
  WHERE coalesce(aberta_em, criada_em::date) >= $1::date`;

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
    const [pacotes, abertas, concluidas, celulas, tarefasHoje] = await Promise.all([
      this.leitura.listar(),
      this.banco.consulta<{ dia: string }>(ABERTAS, [desde]),
      this.banco.consulta<{ em: string; n: number }>(CONCLUIDAS, [desde]),
      dono ? this.ronda.listar() : undefined,
      dono ? this.tarefasDe(hoje) : undefined,
    ]);
    return resumoInicio({ pacotes, abertas: abertas.map((a) => a.dia), concluidas, celulas, tarefasHoje }, hoje);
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
