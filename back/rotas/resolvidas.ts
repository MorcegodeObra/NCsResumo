import { rota } from "@/back/servidor/rota";

/** Cards com NC resolvida desde a penúltima importação, para tirar do quadro (specs/008 R23). */
export const GET = rota("equipe", async ({ servicos }) => ({ pacotes: await servicos.leitura.resolvidas() }));
