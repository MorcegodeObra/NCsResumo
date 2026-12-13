import "server-only";
import type { PacoteVisao } from "@/compartilhado/dominio/tipos";
import type { Banco } from "../banco";
import { ErroHttp } from "../http";
import { AUTOR_DONO, Transacao } from "../pacotes/Transacao";

/** Conclusão dada pelo dono (specs/004). */
export class ServicoConclusao {
  constructor(private readonly banco: Banco) {}

  /** Só de um pacote em Corrigido; tira a urgência e a categoria. */
  concluir(codigo: string, autor = AUTOR_DONO): Promise<PacoteVisao> {
    return Transacao.em(this.banco, async (t) => {
      await t.travar(codigo);
      const p = await t.pacotes.buscar(codigo);
      if (p.coluna !== "corrigido") throw new ErroHttp(409, "Só um pacote em Corrigido pode ser concluído. Atualize a página.");
      await t.db.consulta("UPDATE pacotes SET concluido_em = now(), concluido_ncs = $2::text::jsonb, urgente = false, categoria = NULL WHERE codigo = $1", [
        codigo,
        JSON.stringify(p.ncs.map((n) => n.id)),
      ]);
      await t.registrar(codigo, "pacote_concluido", autor);
      return t.pacotes.buscar(codigo);
    });
  }

  /** Desfaz a conclusão do dono; sem ela, não muda nada. */
  reabrir(codigo: string, autor = AUTOR_DONO): Promise<PacoteVisao> {
    return Transacao.em(this.banco, async (t) => {
      await t.apagarConclusao(codigo, autor);
      return t.pacotes.buscar(codigo);
    });
  }
}
