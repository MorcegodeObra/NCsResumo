import { rota } from "@/back/servidor/rota";
import { intervalo, pedidoLancar } from "@/back/servidor/agenda/validarAgenda";

export const GET = rota("dono", async ({ servicos, req }) => {
  const { de, ate } = intervalo(req.nextUrl.searchParams);
  return { tarefas: await servicos.agenda.listar(de, ate) };
});

export const POST = rota("dono", async ({ servicos, corpo }) => servicos.agenda.lancar(pedidoLancar(await corpo(10_000))));
