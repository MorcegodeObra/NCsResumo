import { rota } from "@/back/servidor/rota";

/** As 1.224 células da Ronda (specs/009, contracts/api.md). Só o dono. */
export const GET = rota("dono", async ({ servicos }) => ({ celulas: await servicos.ronda.listar() }));
