import "server-only";
import { assinatura } from "@/back/dominio/assinatura";
import type { LinhaCard, NCVisao, PacoteVisao } from "@/compartilhado/dominio/tipos";
import type { Banco } from "../banco";
import { ErroIA, gerarResumo } from "../ia";
import { LeituraPacotes } from "../pacotes/LeituraPacotes";
import { AUTOR_DONO, Transacao } from "../pacotes/Transacao";

/** Quem escreve o resumo: a IA em produção, um dublê nos testes. */
export type GeradorResumo = (tarefa: string, ncs: NCVisao[]) => Promise<LinhaCard[]>;

/** Resumo do card pela IA, só do dono (Princípio II). */
export class ServicoResumo {
  constructor(
    private readonly banco: Banco,
    private readonly gerar: GeradorResumo = gerarResumo,
  ) {}

  /** Com `aviso`, a IA falhou e o card não mudou. */
  async resumir(codigo: string, autor = AUTOR_DONO): Promise<{ pacote: PacoteVisao; aviso?: string }> {
    const pacote = await new LeituraPacotes(this.banco).buscar(codigo);
    let linhas: LinhaCard[];
    try {
      linhas = await this.gerar(pacote.tarefa, pacote.ncs);
    } catch (e) {
      console.error(e);
      return { pacote, aviso: `${e instanceof ErroIA ? e.message : "A IA falhou."} O card não mudou.` };
    }
    // A assinatura é das NCs enviadas à IA: se uma importação mudar o pacote no meio, o resumo já nasce inválido.
    return { pacote: await this.salvar(codigo, linhas, assinatura(pacote.ncs), autor) };
  }

  /** Grava o resumo já validado, com a assinatura das NCs que ele cobre. */
  salvar(codigo: string, linhas: LinhaCard[], assinaturaNcs: string, autor = AUTOR_DONO): Promise<PacoteVisao> {
    return Transacao.em(this.banco, async (t) => {
      await t.db.consulta(
        "UPDATE pacotes SET resumo_ia = $2::text::jsonb, resumo_assinatura = $3, resumo_em = now() WHERE codigo = $1",
        [codigo, JSON.stringify(linhas), assinaturaNcs],
      );
      const pacote = await t.pacotes.buscar(codigo);
      await t.registrar(codigo, "resumo_ia_gerado", autor, null, { linhas: linhas.length });
      return pacote;
    });
  }
}
