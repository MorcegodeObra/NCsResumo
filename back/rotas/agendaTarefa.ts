import { rota } from "@/back/servidor/rota";
import { paginaDaRota, pedidoMudar } from "@/back/servidor/agenda/validarAgenda";

export const PATCH = rota("dono", async ({ servicos, params, corpo, quem }) => {
  const pedido = pedidoMudar(await corpo(10_000));
  return servicos.agenda.mudar(await paginaDaRota({ params }), "fvs" in pedido ? { ...pedido, autor: quem.nome } : pedido);
});
