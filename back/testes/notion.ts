// Notion de mentira para os testes: páginas em memória e um fetch que entende as 4 chamadas do contrato.
import type { BaseAgenda, StatusTarefa } from "@/compartilhado/agenda/tipos";
import { BASES } from "@/back/servidor/agenda/propriedades";

interface Dados {
  base: BaseAgenda;
  titulo: string;
  inicio?: string | null;
  fim?: string | null;
  status?: StatusTarefa | null;
  duracao?: number | null;
}

let seq = 0;
export function paginaFicticia(d: Dados): any {
  const b = BASES[d.base];
  const id = `pag-${++seq}`;
  return {
    object: "page",
    id,
    url: `https://www.notion.so/${id}`,
    parent: { type: "data_source_id", data_source_id: b.id },
    properties: {
      [b.titulo]: { type: "title", title: [{ plain_text: d.titulo }] },
      [b.data]: { type: "date", date: d.inicio ? { start: d.inicio, end: d.fim ?? null } : null },
      Status: { type: "select", select: d.status ? { name: d.status } : null },
      "Duração estimada (min)": { type: "number", number: d.duracao ?? null },
      "Tempo real (min)": { type: "number", number: null },
      Observações: { type: "rich_text", rich_text: [] },
      ...(d.base === "fiscalizacoes" ? { Resultado: { type: "select", select: null } } : {}),
    },
  };
}

const json = (corpo: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(corpo), { status, headers: { "content-type": "application/json", ...headers } });

/** Aplica as propriedades enviadas pelo site à página guardada. */
function aplicar(p: any, props: Record<string, any>) {
  for (const [k, v] of Object.entries(props)) {
    if (v.title) p.properties[k] = { type: "title", title: v.title.map((t: any) => ({ plain_text: t.text.content })) };
    else if (v.rich_text) p.properties[k] = { type: "rich_text", rich_text: v.rich_text.map((t: any) => ({ plain_text: t.text.content })) };
    else p.properties[k] = { ...p.properties[k], ...v };
  }
}

export function notionFicticio() {
  const paginas: any[] = [];
  const chamadas: { metodo: string; url: string; corpo: any }[] = [];
  /** Respostas forçadas, uma por chamada, antes do comportamento normal. */
  const falhas: (Response | Error)[] = [];
  const fetch = async (url: string, init: RequestInit = {}) => {
    const metodo = init.method ?? "GET";
    const corpo = init.body ? JSON.parse(String(init.body)) : null;
    chamadas.push({ metodo, url, corpo });
    const f = falhas.shift();
    if (f instanceof Error) throw f;
    if (f) return f;
    const caminho = new URL(url).pathname;
    const q = caminho.match(/^\/v1\/data_sources\/([^/]+)\/query$/);
    if (q) {
      const base = (Object.keys(BASES) as BaseAgenda[]).find((k) => BASES[k].id === q[1])!;
      const [de, ate] = corpo.filter.and.map((c: any) => c.date.on_or_after ?? c.date.on_or_before);
      const daBase = paginas.filter((p) => p.parent.data_source_id === q[1]).filter((p) => {
        const s = p.properties[BASES[base].data].date?.start;
        return s && Date.parse(s.length === 10 ? s + "T12:00:00-03:00" : s) >= Date.parse(de) && Date.parse(s.length === 10 ? s + "T12:00:00-03:00" : s) <= Date.parse(ate);
      });
      // Duas por vez, para exercitar a paginação.
      const desde = Number(corpo.start_cursor ?? 0);
      const pedaco = daBase.slice(desde, desde + 2);
      const mais = desde + 2 < daBase.length;
      return json({ results: pedaco, has_more: mais, next_cursor: mais ? String(desde + 2) : null });
    }
    if (caminho === "/v1/pages" && metodo === "POST") {
      const base = (Object.keys(BASES) as BaseAgenda[]).find((k) => BASES[k].id === corpo.parent.data_source_id)!;
      const p = paginaFicticia({ base, titulo: "" });
      aplicar(p, corpo.properties);
      paginas.push(p);
      return json(p);
    }
    const pg = caminho.match(/^\/v1\/pages\/([^/]+)$/);
    if (pg) {
      const p = paginas.find((x) => x.id === pg[1]);
      if (!p) return json({ object: "error", code: "object_not_found" }, 404);
      if (metodo === "PATCH") aplicar(p, corpo.properties);
      return json(p);
    }
    return json({ object: "error" }, 400);
  };
  return { paginas, chamadas, falhas, fetch: fetch as unknown as typeof globalThis.fetch, json };
}
