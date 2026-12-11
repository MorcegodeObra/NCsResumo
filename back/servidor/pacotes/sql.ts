import "server-only";
import type { NCImportada } from "@/compartilhado/dominio/tipos";

// Formatos de saída fixos, iguais no Postgres e no PGlite.
export const ISO_UTC = (col: string) => `to_char(${col} AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')`;
export const COLUNAS_NC = `id, codigo_pacote, id_item, item, origem, tipo, descricao, sublocal,
  to_char(prazo, 'YYYY-MM-DD') AS prazo, to_char(data_correcao, 'YYYY-MM-DD') AS data_correcao,
  situacao_item, to_char(ultima_inspecao, 'YYYY-MM-DD"T"HH24:MI:SS') AS ultima_inspecao, to_char(aberta_em, 'YYYY-MM-DD') AS aberta_em`;

export type LinhaNC = {
  id: string; codigo_pacote: string; id_item: string; item: string; origem: "fvs" | "fiscalizacao"; tipo: string;
  descricao: string; sublocal: string; prazo: string | null; data_correcao: string | null; situacao_item: string;
  ultima_inspecao: string | null; aberta_em: string | null;
};

export const paraNC = (l: LinhaNC): NCImportada => ({
  id: l.id, codigoPacote: l.codigo_pacote, idItem: l.id_item, item: l.item, origem: l.origem, tipo: l.tipo,
  descricao: l.descricao, sublocal: l.sublocal, prazo: l.prazo, dataCorrecao: l.data_correcao,
  situacaoItem: l.situacao_item, ultimaInspecao: l.ultima_inspecao, abertaEm: l.aberta_em,
});
