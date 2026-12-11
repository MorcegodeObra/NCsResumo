// Agenda no Notion (specs/008, contracts/api.md).
import type { Estado, LocalRonda } from "../obra/tipos";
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
  /** O que a tarefa atende, enquanto está em aberto (specs/010 R8). */
  ligacao?: Ligacao;
}

/** Célula da Ronda ou pacotes que uma tarefa atende (Princípio V g). */
export interface Ligacao {
  celula?: LocalRonda;
  codigos?: string[];
}

/** Sugestão de tarefa (specs/010 R6): o texto vai para o Lançar, com a ligação. */
export interface Sugestao {
  texto: string;
  prazo: string | null; // aaaa-mm-dd
  ligacao: Ligacao;
  /** Tempo previsto: mediana das parecidas já lançadas (vezes > 0) ou o tempo base (vezes = 0). */
  previsao?: { duracao: number; vezes: number };
}
export interface Sugestoes {
  ncs: Sugestao[];
  fvs: Sugestao[];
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
  ligacao?: Ligacao;
}
/** Corpo do PATCH /api/agenda/:pagina. */
export type PedidoMudar =
  | { acao: "confirmar" }
  | { acao: "cancelar" }
  | { acao: "mover"; inicio: string; duracao: number; confirmarConflito?: boolean }
  | {
      acao: "concluir"; tempoReal: number; /** "HH:MM" no dia da tarefa; sem ele, agora (R25). */ terminou?: string; resultado?: Resultado;
      /** FVS da célula ligada (specs/010 R10), com quem marcou. */ fvs?: Exclude<Estado, 0>; autor?: string;
    };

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
