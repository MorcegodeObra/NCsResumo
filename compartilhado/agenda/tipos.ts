// Agenda no Notion (specs/008, contracts/api.md).
export type BaseAgenda = "fiscalizacoes" | "administrativas";
export type StatusTarefa = "A fazer" | "Agendada" | "Em andamento" | "Com ressalvas" | "Concluída" | "Cancelada";
export type Resultado = "Aprovado" | "Com ressalvas" | "Reprovado";

export interface Tarefa {
  pagina: string;
  base: BaseAgenda;
  titulo: string;
  /** Vazio no Notion → "Agendada". */
  status: StatusTarefa;
  /** ISO com deslocamento; só aaaa-mm-dd quando a data não tem hora. */
  inicio: string | null;
  fim: string | null;
  duracao: number | null;
  tempoReal: number | null;
  observacoes: string;
  url: string;
}

export interface Proposta {
  titulo: string;
  base: BaseAgenda;
  inicio: string;
  fim: string;
  duracao: number;
}

/** Corpo do POST /api/agenda; `inicio`, `duracao` e `base` vêm do Alterar e vencem o que foi entendido. */
export interface PedidoLancar {
  id: string;
  texto: string;
  inicio?: string;
  duracao?: number;
  base?: BaseAgenda;
  confirmarConflito?: boolean;
}
/** Corpo do PATCH /api/agenda/:pagina. */
export type PedidoMudar =
  | { acao: "confirmar" }
  | { acao: "cancelar" }
  | { acao: "mover"; inicio: string; duracao: number; confirmarConflito?: boolean }
  | { acao: "concluir"; tempoReal: number; /** "HH:MM" no dia da tarefa; sem ele, agora (R25). */ terminou?: string; resultado?: Resultado };

/** Resposta do lançar e do mover: 200 com `situacao` (CLAUDE.md, "Armadilhas"). */
export type RespostaLancar =
  | { situacao: "criada" | "movida"; tarefa: Tarefa; /** Quantas tarefas parecidas deram a duração. */ parecidas?: number }
  | { situacao: "conflito"; proposta: Proposta; com: Tarefa[] }
  | { situacao: "fora_da_jornada"; proposta: Proposta }
  | { situacao: "dividir"; duracao: number }
  | { situacao: "sem_espaco" };

export const NOME_BASE: Record<BaseAgenda, string> = { fiscalizacoes: "Fiscalizações", administrativas: "Atividades administrativas" };
export const RESULTADOS: Resultado[] = ["Aprovado", "Com ressalvas", "Reprovado"];
/** Status que já não pedem nada do dono. */
export const FECHADAS: StatusTarefa[] = ["Concluída", "Com ressalvas", "Cancelada"];
