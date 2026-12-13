import { rota } from "@/back/servidor/rota";
import { ajustes } from "@/back/servidor/validar";

export const PUT = rota("equipe", async ({ servicos, codigo, corpo, quem }) => {
  const c = await codigo();
  const b = await corpo();
  return { pacote: await servicos.edicao.ajustar(c, quem.nome, ajustes(b)) };
});
