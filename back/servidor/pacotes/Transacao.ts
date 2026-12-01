import "server-only";
import type { Banco, Consultor } from "../banco";
import { LeituraPacotes } from "./LeituraPacotes";
import { RegistroEventos, type Evento } from "./RegistroEventos";

export const AUTOR_DONO = "dono";

/** O que toda mudança usa dentro de uma transação: ler, travar, registrar e manter o (b) do dono coerente. */
export class Transacao {
  readonly pacotes: LeituraPacotes;
  readonly eventos: RegistroEventos;

  private constructor(readonly db: Consultor) {
    this.pacotes = new LeituraPacotes(db);
    this.eventos = new RegistroEventos(db);
  }

  static em<T>(banco: Banco, fn: (t: Transacao) => Promise<T>): Promise<T> {
    return banco.transacao((tx) => fn(new Transacao(tx)));
  }

  /** Trava a linha do pacote até o fim da transação; duas mudanças no mesmo card não se cruzam. */
  async travar(codigo: string): Promise<void> {
    await this.db.consulta("SELECT 1 FROM pacotes WHERE codigo = $1 FOR UPDATE", [codigo]);
  }

  /** Um evento de pacote (ou de NC, com idNc). */
  registrar(codigo: string, tipo: string, autor: string, idNc: string | null = null, detalhe: object = {}): Promise<void> {
    return this.eventos.gravar([{ codigo, idNc, tipo, detalhe, autor } satisfies Evento]);
  }

  async apagarConclusao(codigo: string, autor: string): Promise<void> {
    const apagadas = await this.db.consulta(
      "UPDATE pacotes SET concluido_em = NULL, concluido_ncs = '[]'::jsonb WHERE codigo = $1 AND concluido_em IS NOT NULL RETURNING codigo",
      [codigo],
    );
    if (apagadas.length) await this.registrar(codigo, "pacote_reaberto", autor);
  }

  async apagarArquivo(codigo: string, autor: string): Promise<void> {
    const apagados = await this.db.consulta(
      "UPDATE pacotes SET arquivado_em = NULL, arquivado_ncs = '[]'::jsonb WHERE codigo = $1 AND arquivado_em IS NOT NULL RETURNING codigo",
      [codigo],
    );
    if (apagados.length) await this.registrar(codigo, "pacote_desarquivado", autor);
  }

  /** Apaga a conclusão e o arquivo do dono que deixaram de valer; senão voltariam sozinhos quando as NCs mudassem de novo. */
  async derrubarConclusoes(codigos: string[], autor: string): Promise<void> {
    const afetados = await this.pacotes.filtrar(
      "WHERE (concluido_em IS NOT NULL OR arquivado_em IS NOT NULL) AND codigo = ANY($1::text[])",
      [codigos],
    );
    for (const p of afetados) {
      if (p.coluna !== "concluido") await this.apagarConclusao(p.codigo, autor);
      if (!p.arquivadoEm) await this.apagarArquivo(p.codigo, autor);
    }
  }
}
