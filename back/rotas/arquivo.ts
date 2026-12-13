import { rota } from "@/back/servidor/rota";

export const POST = rota("dono", async ({ servicos, codigo, quem }) => ({ pacote: await servicos.arquivo.arquivar(await codigo(), quem.nome) }));
export const DELETE = rota("dono", async ({ servicos, codigo, quem }) => ({ pacote: await servicos.arquivo.desarquivar(await codigo(), quem.nome) }));
