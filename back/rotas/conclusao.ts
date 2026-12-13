import { rota } from "@/back/servidor/rota";

export const POST = rota("dono", async ({ servicos, codigo, quem }) => ({ pacote: await servicos.conclusao.concluir(await codigo(), quem.nome) }));
export const DELETE = rota("dono", async ({ servicos, codigo, quem }) => ({ pacote: await servicos.conclusao.reabrir(await codigo(), quem.nome) }));
