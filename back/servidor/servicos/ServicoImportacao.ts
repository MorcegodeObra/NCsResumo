import "server-only";
import { situacaoNC } from "@/back/dominio/situacao";
import type { CargaImportacao, Contagens, NCImportada } from "@/compartilhado/dominio/tipos";
import type { Banco } from "../banco";
import type { Evento } from "../pacotes/RegistroEventos";
import { COLUNAS_NC, paraNC, type LinhaNC } from "../pacotes/sql";
import { Transacao } from "../pacotes/Transacao";

const AUTOR_IMPORTACAO = "importação";
const TRAVA_IMPORTACAO = 4242_0001;

/** Importação diária, tudo ou nada (data-model.md, "Transições de importação"). Não toca no (b): marcações, resolução, ajustes. */
export class ServicoImportacao {
  constructor(private readonly banco: Banco) {}

  importar(autor: string, carga: CargaImportacao): Promise<Contagens> {
    return Transacao.em(this.banco, async (t) => {
      const tx = t.db;
      await tx.consulta(`SELECT pg_advisory_xact_lock(${TRAVA_IMPORTACAO})`);

      const pacotesAntes = new Map(
        (await tx.consulta<{ codigo: string; saiu: boolean }>("SELECT codigo, saiu_em IS NOT NULL AS saiu FROM pacotes")).map((p) => [p.codigo, p.saiu]),
      );
      const marcadas = new Set((await tx.consulta<{ id_nc: string }>("SELECT id_nc FROM marcacoes")).map((m) => m.id_nc));
      const ncsAntes = new Map(
        (await tx.consulta<LinhaNC>(`SELECT ${COLUNAS_NC} FROM ncs`)).map((l) => [l.id, situacaoNC(paraNC(l), marcadas.has(l.id))]),
      );

      const ps = carga.pacotes;
      await tx.consulta(
        // Sem tarefaCompleta (aba aberta antes da 010), fica a já gravada.
        `INSERT INTO pacotes (codigo, tarefa, bloco, pavimento, equipes, tarefa_completa)
         SELECT c, t, b, p, e, coalesce(tc, '') FROM unnest($1::text[], $2::text[], $3::text[], $4::text[], $5::text[], $6::text[]) AS x(c, t, b, p, e, tc)
         ON CONFLICT (codigo) DO UPDATE SET tarefa = excluded.tarefa, bloco = excluded.bloco,
           pavimento = excluded.pavimento, equipes = excluded.equipes, saiu_em = NULL, atualizado_em = now(),
           tarefa_completa = CASE WHEN excluded.tarefa_completa = '' THEN pacotes.tarefa_completa ELSE excluded.tarefa_completa END`,
        [ps.map((p) => p.codigo), ps.map((p) => p.tarefa), ps.map((p) => p.bloco), ps.map((p) => p.pavimento), ps.map((p) => p.equipes),
         ps.map((p) => p.tarefaCompleta ?? null)],
      );

      const ns = carga.ncs;
      const col = <K extends keyof NCImportada>(k: K) => ns.map((n) => n[k]);
      await tx.consulta(
        `INSERT INTO ncs (id, codigo_pacote, id_item, item, origem, tipo, descricao, sublocal, prazo, data_correcao, situacao_item, ultima_inspecao, aberta_em)
         SELECT * FROM unnest($1::text[], $2::text[], $3::text[], $4::text[], $5::text[], $6::text[], $7::text[], $8::text[],
                              $9::date[], $10::date[], $11::text[], $12::timestamp[], $13::date[])
         ON CONFLICT (id) DO UPDATE SET codigo_pacote = excluded.codigo_pacote, id_item = excluded.id_item, item = excluded.item,
           origem = excluded.origem, tipo = excluded.tipo, descricao = excluded.descricao, sublocal = excluded.sublocal,
           prazo = excluded.prazo, data_correcao = excluded.data_correcao, situacao_item = excluded.situacao_item,
           ultima_inspecao = excluded.ultima_inspecao, atualizado_em = now(),
           aberta_em = CASE WHEN ncs.aberta_em IS NULL OR excluded.aberta_em < ncs.aberta_em THEN coalesce(excluded.aberta_em, ncs.aberta_em) ELSE ncs.aberta_em END`,
        [col("id"), col("codigoPacote"), col("idItem"), col("item"), col("origem"), col("tipo"), col("descricao"), col("sublocal"),
         col("prazo"), col("dataCorrecao"), col("situacaoItem"), col("ultimaInspecao"), ns.map((n) => n.abertaEm ?? null)],
      );

      const saidos = (
        await tx.consulta<{ codigo: string }>(
          "UPDATE pacotes SET saiu_em = now() WHERE saiu_em IS NULL AND NOT (codigo = ANY($1::text[])) RETURNING codigo",
          [ps.map((p) => p.codigo)],
        )
      ).map((p) => p.codigo);

      const evs: Evento[] = [];
      const ev = (codigo: string, tipo: string, idNc: string | null = null, detalhe: object = {}) =>
        evs.push({ codigo, idNc, tipo, detalhe, autor: AUTOR_IMPORTACAO });
      const novos = ps.filter((p) => !pacotesAntes.has(p.codigo));
      const voltaram = ps.filter((p) => pacotesAntes.get(p.codigo) === true);
      novos.forEach((p) => ev(p.codigo, "pacote_entrou"));
      voltaram.forEach((p) => ev(p.codigo, "pacote_voltou"));
      saidos.forEach((c) => ev(c, "pacote_saiu"));
      let ncsNovas = 0;
      let ncsMudaram = 0;
      for (const n of ns) {
        const depois = situacaoNC(n, marcadas.has(n.id));
        const antes = ncsAntes.get(n.id);
        if (antes === undefined) {
          ncsNovas++;
          ev(n.codigoPacote, "nc_entrou", n.id, { situacao: depois });
        } else if (antes !== depois) {
          ncsMudaram++;
          ev(n.codigoPacote, "nc_situacao_mudou", n.id, { antes, depois });
        }
      }
      await t.eventos.gravar(evs);
      await t.derrubarConclusoes([...pacotesAntes.keys()], AUTOR_IMPORTACAO);

      const contagens: Contagens = {
        pacotes: ps.length, novos: novos.length, saidos: saidos.length, voltaram: voltaram.length,
        ncs: ns.length, ncsNovas, ncsMudaram,
      };
      await tx.consulta("INSERT INTO importacoes (autor, contagens) VALUES ($1, $2::text::jsonb)", [autor, JSON.stringify(contagens)]);
      return contagens;
    });
  }
}
