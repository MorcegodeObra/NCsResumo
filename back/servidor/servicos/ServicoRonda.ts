import "server-only";
import { CELULAS, chave, noCatalogo } from "@/compartilhado/obra/catalogo";
import type { CampoRonda, CelulaRonda, Estado, LocalRonda } from "@/compartilhado/obra/tipos";
import type { Banco } from "../banco";
import { ErroHttp } from "../http";
import { ISO_UTC } from "../pacotes/sql";

const COLUNAS = `bloco, pavimento, servico, obra, fvs, fiscalizacao, nao_conformes AS "naoConformes", ${ISO_UTC("mudou_em")} AS "mudouEm"`;
// O campo vem validado da rota; o mapa garante que só estes três nomes chegam ao SQL.
const COLUNA: Record<CampoRonda, string> = { obra: "obra", fvs: "fvs", fiscalizacao: "fiscalizacao" };

/** Andamento dos serviços na Ronda (specs/009, Princípio V f). Só o dono; a importação não mexe aqui. */
export class ServicoRonda {
  constructor(private readonly banco: Banco) {}

  /** As 1.224 células do catálogo; a que falta no banco vem zerada. */
  async listar(): Promise<CelulaRonda[]> {
    const linhas = new Map((await this.banco.consulta<CelulaRonda>(`SELECT ${COLUNAS} FROM ronda_celulas`)).map((l) => [chave(l), l]));
    return CELULAS.map(({ fvsPadrao, ...l }) => linhas.get(chave(l)) ?? { ...l, obra: 0, fvs: 0, fiscalizacao: 0, naoConformes: 0, mudouEm: null });
  }

  /**
   * Muda um campo só, com a linha travada: campos diferentes da mesma célula não se atropelam (R9).
   * O mesmo valor não gera evento; entrar em não conforme (2) na FVS ou na fiscalização soma 1, até 9 (R3).
   */
  async mudar(autor: string, l: LocalRonda, campo: CampoRonda, valor: Estado): Promise<CelulaRonda> {
    if (!noCatalogo(l)) throw new ErroHttp(404, "Célula fora do catálogo da Ronda.");
    const onde = [l.bloco, l.pavimento, l.servico];
    return this.banco.transacao(async (tx) => {
      await tx.consulta("INSERT INTO ronda_celulas (bloco, pavimento, servico) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING", onde);
      const filtro = "WHERE bloco = $1 AND pavimento = $2 AND servico = $3";
      const [antes] = await tx.consulta<CelulaRonda>(`SELECT ${COLUNAS} FROM ronda_celulas ${filtro} FOR UPDATE`, onde);
      if (antes[campo] === valor) return antes;
      const nc = valor === 2 && campo !== "obra" ? 1 : 0;
      const [depois] = await tx.consulta<CelulaRonda>(
        `UPDATE ronda_celulas SET ${COLUNA[campo]} = $4, nao_conformes = least(9, nao_conformes + $5), mudou_em = now() ${filtro} RETURNING ${COLUNAS}`,
        [...onde, valor, nc],
      );
      await tx.consulta(
        "INSERT INTO ronda_eventos (bloco, pavimento, servico, campo, antes, depois, autor) VALUES ($1, $2, $3, $4, $5, $6, $7)",
        [...onde, campo, antes[campo], valor, autor],
      );
      return depois;
    });
  }
}
