// Tarefas fictícias e um fetch de mentira para as telas da agenda.
import { vi } from "vitest";
import type { Sugestoes, Tarefa } from "@/compartilhado/agenda/tipos";

export const tarefa = (t: Partial<Tarefa> = {}): Tarefa => ({
  pagina: "pag-1", base: "administrativas", titulo: "Montar ficha do bloco 3", status: "A fazer",
  inicio: "2026-12-10T15:15:00-03:00", fim: "2026-12-10T15:45:00-03:00", duracao: 30, tempoReal: null, observacoes: "", url: "https://notion.so/pag-1",
  ...t,
});

/** GET /api/agenda devolve `porDia(de)`; PATCH devolve `aoMudar(corpo)`; POST, `aoLancar(corpo)`; as sugestões, `sugestoes`. */
export function fetchAgenda(
  porDia: (de: string, ate: string) => Tarefa[],
  aoMudar: (corpo: any) => unknown = (c) => ({ tarefa: tarefa({ status: "Agendada", ...c }) }),
  sugestoes: Sugestoes = { ncs: [], fvs: [] },
  aoLancar: (corpo: any) => unknown = () => ({ situacao: "criada", tarefa: tarefa() }),
) {
  const f = vi.fn(async (url: string, init: RequestInit = {}) => {
    const u = new URL(url, "http://x");
    const corpo = init.body ? JSON.parse(String(init.body)) : null;
    const r =
      init.method === "PATCH" ? await aoMudar(corpo)
      : init.method === "POST" ? await aoLancar(corpo)
      : u.pathname === "/api/agenda/sugestoes" ? sugestoes
      : { tarefas: porDia(u.searchParams.get("de")!, u.searchParams.get("ate")!) };
    return new Response(JSON.stringify(r));
  });
  vi.stubGlobal("fetch", f);
  return f;
}
export const patches = (f: ReturnType<typeof fetchAgenda>) =>
  f.mock.calls.filter(([, i]) => (i as RequestInit)?.method === "PATCH").map(([u, i]) => [u, JSON.parse(String((i as RequestInit).body))]);
