import { rota } from "@/back/servidor/rota";

export const POST = rota("dono", async ({ servicos, codigo }) => ({ pacote: await servicos.conclusao.concluir(await codigo()) }));
export const DELETE = rota("dono", async ({ servicos, codigo }) => ({ pacote: await servicos.conclusao.reabrir(await codigo()) }));
