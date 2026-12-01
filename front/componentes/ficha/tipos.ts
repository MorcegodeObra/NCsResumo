import type { PacoteVisao } from "@/compartilhado/dominio/tipos";

/** Grava uma ação que devolve o pacote novo e o entrega à tela, com trava e erro (useAcao). */
export type TrocarPor = (acao: () => Promise<PacoteVisao>) => Promise<void>;
