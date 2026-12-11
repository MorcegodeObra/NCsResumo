import { rota } from "@/back/servidor/rota";

/** Sugestões da agenda do dono (specs/010 R6). */
export const GET = rota("dono", async ({ servicos }) => servicos.agenda.sugestoes());
