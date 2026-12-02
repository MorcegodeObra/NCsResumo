import type { PacoteVisao } from "@/compartilhado/dominio/tipos";

export type Ordem = "recente" | "antiga" | "local" | "prazo" | "servico" | "empresa";
export const NOME_ORDEM: Record<Ordem, string> = {
  recente: "NC mais nova primeiro",
  antiga: "NC mais antiga primeiro",
  local: "Bloco e pavimento",
  prazo: "Prazo mais próximo",
  servico: "Serviço",
  empresa: "Empresa",
};

const txt = (a: string, b: string) => a.localeCompare(b, "pt-BR", { numeric: true, sensitivity: "base" });
const FIM = "9"; // datas vazias vão para o fim
const CRITERIO: Record<Ordem, (a: PacoteVisao, b: PacoteVisao) => number> = {
  recente: (a, b) => (b.recenteEm ?? "").localeCompare(a.recenteEm ?? ""),
  antiga: (a, b) => (a.recenteEm ?? FIM).localeCompare(b.recenteEm ?? FIM),
  local: () => 0, // o desempate já é por local
  prazo: (a, b) => (a.prazo ?? FIM).localeCompare(b.prazo ?? FIM),
  servico: (a, b) => txt(a.tarefa, b.tarefa),
  empresa: (a, b) => txt(a.equipes || "~", b.equipes || "~"),
};

export const ehOrdem = (o: string): o is Ordem => o in CRITERIO;

/** Ordena pelo critério e desempata por bloco e pavimento ("Bloco 2" antes de "Bloco 10"). */
export const ordenar = (ps: PacoteVisao[], o: Ordem) =>
  [...ps].sort((a, b) => CRITERIO[o](a, b) || txt(a.bloco, b.bloco) || txt(a.pavimento, b.pavimento));
