import { rota } from "@/back/servidor/rota";
import { paginaDaRota, pedidoMudar } from "@/back/servidor/agenda/validarAgenda";

export const PATCH = rota("dono", async ({ servicos, params, corpo }) =>
  servicos.agenda.mudar(await paginaDaRota({ params }), pedidoMudar(await corpo(10_000))),
);
