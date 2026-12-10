// Conversão entre a página do Notion e a Tarefa (contracts/notion.md, "Bases").
import type { BaseAgenda, Resultado, StatusTarefa, Tarefa } from "@/compartilhado/agenda/tipos";
import { ErroHttp } from "../http";

export const BASES: Record<BaseAgenda, { id: string; titulo: string; data: string }> = {
  fiscalizacoes: { id: "56a26458-08ca-4137-82ea-de682bab959a", titulo: "Fiscalização", data: "Realizado em" },
  administrativas: { id: "ff99e637-667f-4ab3-a39e-7d0160905cd7", titulo: "Atividade", data: "Agendamento" },
};
export const P = { status: "Status", duracao: "Duração estimada (min)", tempoReal: "Tempo real (min)", obs: "Observações", resultado: "Resultado" };

/** Nomes das propriedades que o site lê, para `filter_properties`. */
export const lidas = (base: BaseAgenda) => [BASES[base].titulo, BASES[base].data, P.status, P.duracao, P.tempoReal, P.obs];

export const baseDaFonte = (id: string | undefined): BaseAgenda | null =>
  (Object.keys(BASES) as BaseAgenda[]).find((b) => BASES[b].id === id) ?? null;

function campo(p: any, nome: string) {
  const v = p.properties?.[nome];
  if (!v) throw new ErroHttp(503, `O campo "${nome}" não foi encontrado no Notion.`);
  return v;
}
const texto = (v: any) => ((v.title ?? v.rich_text ?? []) as any[]).map((t) => t.plain_text ?? "").join("");

/** Página → Tarefa; null se não é de uma das duas bases. */
export function lerPagina(p: any): Tarefa | null {
  const base = baseDaFonte(p?.parent?.data_source_id);
  if (!base) return null;
  const data = campo(p, BASES[base].data).date;
  return {
    pagina: p.id,
    base,
    titulo: texto(campo(p, BASES[base].titulo)),
    status: (campo(p, P.status).select?.name as StatusTarefa) || "Agendada", // R17
    inicio: data?.start ?? null,
    fim: data?.end ?? null,
    duracao: campo(p, P.duracao).number ?? null,
    tempoReal: campo(p, P.tempoReal).number ?? null,
    observacoes: texto(campo(p, P.obs)),
    url: p.url ?? "",
  };
}

export interface Campos {
  titulo?: string;
  inicio?: string | null;
  fim?: string | null;
  duracao?: number;
  status?: StatusTarefa;
  resultado?: Resultado;
  tempoReal?: number;
  observacoes?: string;
}

/** Campos → propriedades do Notion; só os que vieram. */
export function propriedadesDe(base: BaseAgenda, c: Campos): Record<string, unknown> {
  const r: Record<string, unknown> = {};
  if (c.titulo !== undefined) r[BASES[base].titulo] = { title: [{ text: { content: c.titulo } }] };
  if (c.inicio !== undefined) r[BASES[base].data] = { date: c.inicio ? { start: c.inicio, end: c.fim ?? null } : null };
  if (c.duracao !== undefined) r[P.duracao] = { number: c.duracao };
  if (c.status !== undefined) r[P.status] = { select: { name: c.status } };
  if (c.resultado !== undefined) r[P.resultado] = { select: { name: c.resultado } };
  if (c.tempoReal !== undefined) r[P.tempoReal] = { number: c.tempoReal };
  if (c.observacoes !== undefined) r[P.obs] = { rich_text: [{ text: { content: c.observacoes } }] };
  return r;
}
