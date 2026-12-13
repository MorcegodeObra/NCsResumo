import { rota } from "@/back/servidor/rota";

export const POST = rota("dono", async ({ servicos, codigo, idNc, quem }) => ({ pacote: await servicos.arquivo.arquivarNc(await codigo(), await idNc(), quem.nome) }));
export const DELETE = rota("dono", async ({ servicos, codigo, idNc, quem }) => ({ pacote: await servicos.arquivo.desarquivarNc(await codigo(), await idNc(), quem.nome) }));
