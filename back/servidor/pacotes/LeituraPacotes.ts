import "server-only";
import { montarVisao } from "@/back/dominio/visao";
import type { CampoPacote, Categoria, EventoVisao, LinhaCard, PacoteResolvido, PacoteVisao } from "@/compartilhado/dominio/tipos";
import type { Consultor } from "../banco";
import { ErroHttp } from "../http";
import { COLUNAS_NC, ISO_UTC, paraNC, type LinhaNC } from "./sql";

type LinhaPacote = {
  codigo: string; tarefa: string; bloco: string; pavimento: string; equipes: string; saiu_em: string | null;
  resumo_ia: LinhaCard[] | null; resumo_assinatura: string | null;
  resolucao: string; concluido_em: string | null; concluido_ncs: string[];
  arquivado_em: string | null; arquivado_ncs: string[]; urgente: boolean; categoria: Categoria | null;
  ajustes: Partial<Record<CampoPacote, string>>;
};

// Eventos de resolução depois da penúltima importação (os dela ficam de fora), que ainda valem hoje.
const RESOLVIDAS = `
  WITH desde AS (SELECT coalesce((SELECT em FROM importacoes ORDER BY id DESC OFFSET 1 LIMIT 1), '-infinity') AS em)
  SELECT e.codigo_pacote AS codigo, e.id_nc AS id, n.item, e.autor,
    coalesce(n.ajustes->>'descricao', n.descricao) AS descricao, coalesce(n.ajustes->>'sublocal', n.sublocal) AS sublocal
  FROM eventos e CROSS JOIN desde
  JOIN pacotes p ON p.codigo = e.codigo_pacote
  LEFT JOIN ncs n ON n.id = e.id_nc
  WHERE e.em > desde.em AND (
    (e.tipo = 'pacote_saiu' AND p.saiu_em IS NOT NULL)
    OR (e.tipo = 'pacote_concluido' AND p.concluido_em IS NOT NULL)
    OR (e.tipo = 'nc_situacao_mudou' AND e.detalhe->>'depois' <> 'aberta' AND n.id IS NOT NULL)
    OR (e.tipo = 'nc_marcada' AND EXISTS (SELECT 1 FROM marcacoes m WHERE m.id_nc = e.id_nc)))
  ORDER BY e.id DESC LIMIT 1000`;

/** Monta a PacoteVisao a partir das tabelas (data-model.md). Só lê. */
export class LeituraPacotes {
  constructor(private readonly db: Consultor) {}

  listar(): Promise<PacoteVisao[]> {
    return this.filtrar();
  }

  /** Visão de um pacote; 404 se ele não existe. */
  async buscar(codigo: string): Promise<PacoteVisao> {
    const [p] = await this.filtrar("WHERE codigo = $1", [codigo]);
    if (!p) throw new ErroHttp(404, "Pacote não encontrado.");
    return p;
  }

  /** Os 200 eventos mais novos; funciona também para pacote excluído (eventos não têm FK). */
  async historico(codigo: string): Promise<EventoVisao[]> {
    const evs = await this.db.consulta<EventoVisao>(
      `SELECT tipo, id_nc AS "idNc", detalhe, autor, ${ISO_UTC("em")} AS em FROM eventos WHERE codigo_pacote = $1 ORDER BY id DESC LIMIT 200`,
      [codigo],
    );
    if (!evs.length) throw new ErroHttp(404, "Pacote não encontrado.");
    return evs;
  }

  /** Cards com NC resolvida desde a penúltima importação, o mais recente primeiro (specs/008 R23). */
  async resolvidas(): Promise<PacoteResolvido[]> {
    const evs = await this.db.consulta<{ codigo: string; id: string | null; item: string; descricao: string; sublocal: string; autor: string }>(RESOLVIDAS);
    const visoes = new Map((await this.filtrar("WHERE codigo = ANY($1::text[])", [[...new Set(evs.map((e) => e.codigo))]])).map((v) => [v.codigo, v]));
    const r = new Map<string, PacoteResolvido>();
    for (const e of evs) {
      const v = visoes.get(e.codigo)!;
      if (!r.has(e.codigo)) r.set(e.codigo, { codigo: v.codigo, tarefa: v.tarefa, bloco: v.bloco, pavimento: v.pavimento, saiu: false, ncs: [] });
      const p = r.get(e.codigo)!;
      if (!e.id) p.saiu = true;
      else if (!p.ncs.some((n) => n.id === e.id)) p.ncs.push({ id: e.id, item: e.item, descricao: e.descricao, sublocal: e.sublocal, por: e.autor });
    }
    return [...r.values()];
  }

  async filtrar(filtro = "", params: unknown[] = []): Promise<PacoteVisao[]> {
    const pacotes = await this.db.consulta<LinhaPacote>(
      `SELECT codigo, tarefa, bloco, pavimento, equipes, ${ISO_UTC("saiu_em")} AS saiu_em, resumo_ia, resumo_assinatura, resolucao,
         ${ISO_UTC("concluido_em")} AS concluido_em, concluido_ncs, ${ISO_UTC("arquivado_em")} AS arquivado_em, arquivado_ncs, urgente,
         categoria, ajustes FROM pacotes ${filtro}`,
      params,
    );
    const codigos = pacotes.map((p) => p.codigo);
    const ncs = (
      await this.db.consulta<LinhaNC & { ajustes: { descricao?: string; sublocal?: string }; arquivada_em: string | null; criada_em: string }>(
        `SELECT ${COLUNAS_NC}, ajustes, ${ISO_UTC("arquivada_em")} AS arquivada_em, ${ISO_UTC("criada_em")} AS criada_em
         FROM ncs WHERE codigo_pacote = ANY($1::text[]) ORDER BY id`,
        [codigos],
      )
    ).map((l) => ({ ...paraNC(l), ...l.ajustes, arquivadaEm: l.arquivada_em, criadaEm: l.criada_em }));
    const arquivadas = Object.fromEntries(ncs.filter((n) => n.arquivadaEm).map((n) => [n.id, n.arquivadaEm!]));
    const criadas = Object.fromEntries(ncs.map((n) => [n.id, n.criadaEm]));
    const marcacoes = Object.fromEntries(
      (await this.db.consulta<{ id_nc: string; autor: string }>(
        "SELECT m.id_nc, m.autor FROM marcacoes m JOIN ncs n ON n.id = m.id_nc WHERE n.codigo_pacote = ANY($1::text[])",
        [codigos],
      )).map((m) => [m.id_nc, m.autor]),
    );
    return pacotes
      .map(({ ajustes: { prazo, ...ajustes }, ...p }) =>
        montarVisao(
          { codigo: p.codigo, tarefa: p.tarefa, bloco: p.bloco, pavimento: p.pavimento, equipes: p.equipes, saiuEm: p.saiu_em, ...ajustes },
          ncs.filter((n) => n.codigoPacote === p.codigo),
          {
            marcacoes,
            resolucao: p.resolucao,
            prazo,
            conclusao: p.concluido_em ? { em: p.concluido_em, ncs: p.concluido_ncs } : null,
            arquivo: p.arquivado_em ? { em: p.arquivado_em, ncs: p.arquivado_ncs } : null,
            arquivadas,
            criadas,
            urgente: p.urgente,
            categoria: p.categoria,
            resumo: p.resumo_ia && p.resumo_assinatura ? { linhas: p.resumo_ia, assinatura: p.resumo_assinatura } : null,
          },
        ),
      )
      .sort((a, b) => a.bloco.localeCompare(b.bloco, "pt-BR", { numeric: true }) || a.codigo.localeCompare(b.codigo));
  }
}
