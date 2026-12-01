import { rota } from "@/back/servidor/rota";

export const POST = rota("dono", async ({ servicos, codigo }) => servicos.resumo.resumir(await codigo()));
