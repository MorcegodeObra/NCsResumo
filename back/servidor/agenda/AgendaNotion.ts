import "server-only";
import type { BaseAgenda, Tarefa } from "@/compartilhado/agenda/tipos";
import { ErroHttp } from "../http";
import { BASES, lerPagina, lidas, propriedadesDe } from "./propriedades";
import type { Mudanca, NovaTarefa, RepositorioAgenda } from "./RepositorioAgenda";

const API = "https://api.notion.com/v1";
const VERSAO = "2026-03-11";
const DESLIGADA = "A agenda não está ligada ao Notion.";
const SEM_RESPOSTA = "O Notion não respondeu. Tente de novo.";
const ID_PAGINA = /^[\w-]{1,64}$/;

const esperarMs = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** O Notion pela API (contracts/notion.md). Lê NOTION_TOKEN só quando é chamada: sem ele o kanban continua de pé. */
export class AgendaNotion implements RepositorioAgenda {
  constructor(
    private readonly fetcher: typeof fetch = (...a) => fetch(...a),
    private readonly token: () => string | undefined = () => process.env.NOTION_TOKEN,
    private readonly esperar: (ms: number) => Promise<void> = esperarMs,
  ) {}

  private async chamar(metodo: string, caminho: string, corpo?: unknown, repetir = metodo === "GET" || caminho.includes("/query?")): Promise<any> {
    const token = this.token();
    if (!token) throw new ErroHttp(503, DESLIGADA);
    let r: Response;
    try {
      r = await this.fetcher(API + caminho, {
        method: metodo,
        headers: { Authorization: `Bearer ${token}`, "Notion-Version": VERSAO, "Content-Type": "application/json" },
        body: corpo === undefined ? undefined : JSON.stringify(corpo),
        signal: AbortSignal.timeout(10_000),
        cache: "no-store",
      });
    } catch {
      throw new ErroHttp(503, SEM_RESPOSTA);
    }
    if (r.status === 429 && repetir) {
      await this.esperar(Math.min(Number(r.headers.get("retry-after")) || 1, 3) * 1000);
      return this.chamar(metodo, caminho, corpo, false);
    }
    if (r.status === 401 || r.status === 403) throw new ErroHttp(503, DESLIGADA);
    if (r.status === 404) return null;
    if (r.status === 429 || r.status >= 500) throw new ErroHttp(503, SEM_RESPOSTA);
    const json = await r.json().catch(() => ({}));
    if (!r.ok) throw new ErroHttp(503, `O Notion recusou: ${String(json?.message ?? r.status).slice(0, 200)}`);
    return json;
  }

  private async listarBase(base: BaseAgenda, de: string, ate: string): Promise<Tarefa[]> {
    const b = BASES[base];
    const filtro = lidas(base).map((p) => `filter_properties[]=${encodeURIComponent(p)}`).join("&");
    const tarefas: Tarefa[] = [];
    let cursor: string | undefined;
    do {
      const r = await this.chamar("POST", `/data_sources/${b.id}/query?${filtro}`, {
        filter: { and: [{ property: b.data, date: { on_or_after: `${de}T00:00:00-03:00` } }, { property: b.data, date: { on_or_before: `${ate}T23:59:59-03:00` } }] },
        page_size: 100,
        ...(cursor ? { start_cursor: cursor } : {}),
      });
      for (const p of r?.results ?? []) {
        const t = lerPagina(p);
        if (t && t.status !== "Cancelada") tarefas.push(t);
      }
      cursor = r?.has_more ? r.next_cursor : undefined;
    } while (cursor);
    return tarefas;
  }

  async listar(de: string, ate: string): Promise<Tarefa[]> {
    // Uma base depois da outra: o limite é de 3 requisições por segundo.
    const todas = [...(await this.listarBase("fiscalizacoes", de, ate)), ...(await this.listarBase("administrativas", de, ate))];
    return todas.sort((a, b) => Date.parse(a.inicio ?? "") - Date.parse(b.inicio ?? ""));
  }

  async buscar(pagina: string): Promise<Tarefa | null> {
    if (!ID_PAGINA.test(pagina)) return null;
    return lerPagina(await this.chamar("GET", `/pages/${pagina}`));
  }

  async criar(n: NovaTarefa): Promise<Tarefa> {
    const p = await this.chamar("POST", "/pages", {
      parent: { type: "data_source_id", data_source_id: BASES[n.base].id },
      properties: propriedadesDe(n.base, n),
    });
    return lerPagina(p)!;
  }

  async mudar(t: Tarefa, m: Mudanca): Promise<Tarefa> {
    const p = await this.chamar("PATCH", `/pages/${t.pagina}`, { properties: propriedadesDe(t.base, m) });
    return lerPagina(p) ?? t;
  }
}
