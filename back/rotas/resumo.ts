import { rota } from "@/back/servidor/rota";

export const POST = rota("dono", async ({ servicos, codigo, quem }) => servicos.resumo.resumir(await codigo(), quem.nome));
