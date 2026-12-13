import "server-only";
import type { Banco } from "../banco";
import { ErroHttp } from "../http";
import { AUTOR_DONO, Transacao } from "../pacotes/Transacao";

/** Exclusão definitiva pelo dono: NCs e marcações vão junto (cascade); os eventos ficam, com a resolução apagada. */
export class ServicoExclusao {
  constructor(private readonly banco: Banco) {}

  excluir(codigo: string, autor = AUTOR_DONO): Promise<void> {
    return Transacao.em(this.banco, async (t) => {
      const [apagado] = await t.db.consulta(
        `DELETE FROM pacotes p WHERE codigo = $1
         RETURNING tarefa, bloco, pavimento, resolucao,
           (SELECT count(*)::int FROM ncs WHERE codigo_pacote = p.codigo) AS ncs,
           (SELECT count(*)::int FROM marcacoes m JOIN ncs n ON n.id = m.id_nc WHERE n.codigo_pacote = p.codigo) AS marcacoes`,
        [codigo],
      );
      if (!apagado) throw new ErroHttp(404, "Pacote não encontrado.");
      await t.registrar(codigo, "pacote_excluido", autor, null, apagado);
    });
  }
}
