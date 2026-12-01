import { rota } from "@/back/servidor/rota";

export const POST = rota("dono", async ({ servicos, codigo, idNc }) => ({ pacote: await servicos.arquivo.arquivarNc(await codigo(), await idNc()) }));
export const DELETE = rota("dono", async ({ servicos, codigo, idNc }) => ({ pacote: await servicos.arquivo.desarquivarNc(await codigo(), await idNc()) }));
