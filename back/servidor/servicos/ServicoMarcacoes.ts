import "server-only";
import type { PacoteVisao } from "@/compartilhado/dominio/tipos";
import type { Banco } from "../banco";
import { Transacao } from "../pacotes/Transacao";

/** NCs que a equipe marca como corrigidas; só gera evento para as linhas que de fato mudaram. */
export class ServicoMarcacoes {
  constructor(private readonly banco: Banco) {}

  marcar(codigo: string, autor: string, ncs: string[]): Promise<PacoteVisao> {
    return this.mudar(
      codigo, autor, "nc_marcada",
      // ORDER BY: duas marcações simultâneas travam as linhas na mesma ordem.
      `INSERT INTO marcacoes (id_nc, autor)
       SELECT id, $3::text FROM ncs WHERE codigo_pacote = $1 AND id = ANY($2::text[]) ORDER BY id
       ON CONFLICT (id_nc) DO NOTHING RETURNING id_nc`,
      [codigo, ncs, autor],
    );
  }

  desmarcar(codigo: string, autor: string, ncs: string[]): Promise<PacoteVisao> {
    return this.mudar(
      codigo, autor, "nc_desmarcada",
      `DELETE FROM marcacoes m USING ncs n
       WHERE n.id = m.id_nc AND n.codigo_pacote = $1 AND m.id_nc = ANY($2::text[]) RETURNING m.id_nc`,
      [codigo, ncs],
    );
  }

  private mudar(codigo: string, autor: string, tipo: string, sql: string, params: unknown[]): Promise<PacoteVisao> {
    return Transacao.em(this.banco, async (t) => {
      const mudaram = await t.db.consulta<{ id_nc: string }>(sql, params);
      await t.eventos.gravar(mudaram.map((m) => ({ codigo, idNc: m.id_nc, tipo, detalhe: {}, autor })));
      await t.derrubarConclusoes([codigo], autor);
      return t.pacotes.buscar(codigo);
    });
  }
}
