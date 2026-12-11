// Ronda da obra (specs/009, contracts/api.md). Sem imports: o roteiro de migração roda este código no Node.
export type CampoRonda = "obra" | "fvs" | "fiscalizacao";
export type Estado = 0 | 1 | 2;

/** Bloco + pavimento + serviço: uma das 1.224 células do catálogo. */
export interface LocalRonda {
  bloco: number; // 1 a 24
  pavimento: string;
  servico: string;
}

export interface CelulaRonda extends LocalRonda {
  obra: Estado; // não iniciado, em andamento, pronto
  fvs: Estado; // pendente, OK, não conforme
  fiscalizacao: Estado;
  naoConformes: number; // 0 a 9
  mudouEm: string | null;
}

/** Situação calculada (referencia/logica-cadeia.js): k é a classe, t o texto, d os dias de espera. */
export type ClasseSituacao = "ok" | "nc" | "aq" | "af" | "and" | "lib" | "bq" | "";
export interface Situacao {
  k: ClasseSituacao;
  t: string;
  d?: number | null;
}
