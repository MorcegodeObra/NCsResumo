import { rota } from "@/back/servidor/rota";

/** Números da página Início; Ronda e agenda só para o dono (specs/011 R24). */
export const GET = rota("equipe", async ({ servicos, papel }) => servicos.inicio.resumo(papel === "dono"));
