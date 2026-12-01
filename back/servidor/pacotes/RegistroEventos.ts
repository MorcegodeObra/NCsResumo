import "server-only";
import type { Consultor } from "../banco";

export type Evento = { codigo: string; idNc: string | null; tipo: string; detalhe: object; autor: string };

/** Histórico (c): toda mudança grava aqui; sem FK, sobrevive à exclusão do pacote. */
export class RegistroEventos {
  constructor(private readonly db: Consultor) {}

  async gravar(evs: Evento[]): Promise<void> {
    if (!evs.length) return;
    await this.db.consulta(
      `INSERT INTO eventos (codigo_pacote, id_nc, tipo, detalhe, autor)
       SELECT c, i, t, d::jsonb, a FROM unnest($1::text[], $2::text[], $3::text[], $4::text[], $5::text[]) AS e(c, i, t, d, a)`,
      [evs.map((e) => e.codigo), evs.map((e) => e.idNc), evs.map((e) => e.tipo), evs.map((e) => JSON.stringify(e.detalhe)), evs.map((e) => e.autor)],
    );
  }
}
