import { rota } from "@/back/servidor/rota";

export const POST = rota("dono", async ({ servicos, codigo }) => ({ pacote: await servicos.arquivo.arquivar(await codigo()) }));
export const DELETE = rota("dono", async ({ servicos, codigo }) => ({ pacote: await servicos.arquivo.desarquivar(await codigo()) }));
