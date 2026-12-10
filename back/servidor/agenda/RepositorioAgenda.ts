import type { BaseAgenda, Resultado, StatusTarefa, Tarefa } from "@/compartilhado/agenda/tipos";

export interface NovaTarefa {
  base: BaseAgenda;
  titulo: string;
  inicio: string;
  fim: string;
  duracao: number;
  status: StatusTarefa;
}

/** O que muda numa tarefa; `inicio: null` tira a data do calendário. */
export interface Mudanca {
  status?: StatusTarefa;
  inicio?: string | null;
  fim?: string | null;
  duracao?: number;
  tempoReal?: number;
  resultado?: Resultado;
  observacoes?: string;
}

/** Onde as tarefas moram (o Notion, na produção). Nunca apaga (Restrições Técnicas, Agenda). */
export interface RepositorioAgenda {
  /** As duas bases, com data entre `de` e `ate` (aaaa-mm-dd, inclusive), sem as canceladas, por início. */
  listar(de: string, ate: string): Promise<Tarefa[]>;
  /** null se a página não existe ou não é de uma das duas bases. */
  buscar(pagina: string): Promise<Tarefa | null>;
  criar(nova: NovaTarefa): Promise<Tarefa>;
  mudar(tarefa: Tarefa, mudanca: Mudanca): Promise<Tarefa>;
}
