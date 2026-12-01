import { rota } from "@/back/servidor/rota";

export const GET = rota("equipe", async ({ servicos, codigo }) => ({ eventos: await servicos.leitura.historico(await codigo()) }));
