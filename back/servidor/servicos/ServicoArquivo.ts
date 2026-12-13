import "server-only";
import type { PacoteVisao } from "@/compartilhado/dominio/tipos";
import type { Banco } from "../banco";
import { ErroHttp } from "../http";
import { AUTOR_DONO, Transacao } from "../pacotes/Transacao";

/** Arquivo do card e das NCs, só pelo dono (specs/005). */
export class ServicoArquivo {
  constructor(private readonly banco: Banco) {}

  /** Cobre as NCs visíveis agora e tira a urgência. */
  arquivar(codigo: string, autor = AUTOR_DONO): Promise<PacoteVisao> {
    return Transacao.em(this.banco, async (t) => {
      await t.travar(codigo);
      const p = await t.pacotes.buscar(codigo);
      if (p.arquivadoEm) throw new ErroHttp(409, "O card já está arquivado. Atualize a página.");
      if (!p.ncs.length) throw new ErroHttp(409, "O card não tem NC pendente para arquivar.");
      await t.db.consulta("UPDATE pacotes SET arquivado_em = now(), arquivado_ncs = $2::text::jsonb, urgente = false WHERE codigo = $1", [
        codigo,
        JSON.stringify(p.ncs.map((n) => n.id)),
      ]);
      await t.registrar(codigo, "pacote_arquivado", autor);
      return t.pacotes.buscar(codigo);
    });
  }

  /** Desarquiva o card e as NCs dele, para que ele volte de fato ao kanban. */
  desarquivar(codigo: string, autor = AUTOR_DONO): Promise<PacoteVisao> {
    return Transacao.em(this.banco, async (t) => {
      await t.travar(codigo);
      if (!(await t.pacotes.buscar(codigo)).arquivadoEm) throw new ErroHttp(409, "O card não está arquivado. Atualize a página.");
      await t.apagarArquivo(codigo, autor);
      const soltas = await t.db.consulta<{ id: string }>(
        "UPDATE ncs SET arquivada_em = NULL WHERE codigo_pacote = $1 AND arquivada_em IS NOT NULL RETURNING id",
        [codigo],
      );
      await t.eventos.gravar(soltas.map((n) => ({ codigo, idNc: n.id, tipo: "nc_desarquivada", detalhe: {}, autor })));
      return t.pacotes.buscar(codigo);
    });
  }

  arquivarNc(codigo: string, id: string, autor = AUTOR_DONO): Promise<PacoteVisao> {
    return this.mudarNc(codigo, id, true, autor);
  }

  desarquivarNc(codigo: string, id: string, autor = AUTOR_DONO): Promise<PacoteVisao> {
    return this.mudarNc(codigo, id, false, autor);
  }

  /** 404 se a NC não é do pacote, 409 se não está no estado esperado. */
  private mudarNc(codigo: string, id: string, arquivando: boolean, autor: string): Promise<PacoteVisao> {
    return Transacao.em(this.banco, async (t) => {
      await t.travar(codigo);
      const p = await t.pacotes.buscar(codigo);
      if (!(await t.db.consulta("SELECT 1 FROM ncs WHERE id = $1 AND codigo_pacote = $2", [id, codigo])).length)
        throw new ErroHttp(404, "NC não encontrada neste pacote.");
      if (!(arquivando ? p.ncs : p.arquivadas).some((n) => n.id === id))
        throw new ErroHttp(409, arquivando ? "Só uma NC pendente do card pode ser arquivada." : "A NC não está arquivada. Atualize a página.");
      await t.db.consulta(`UPDATE ncs SET arquivada_em = ${arquivando ? "now()" : "NULL"} WHERE id = $1`, [id]);
      await t.registrar(codigo, arquivando ? "nc_arquivada" : "nc_desarquivada", autor, id);
      await t.derrubarConclusoes([codigo], autor);
      return t.pacotes.buscar(codigo);
    });
  }
}
