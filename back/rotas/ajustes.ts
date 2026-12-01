import { rota } from "@/back/servidor/rota";
import { ajustes, autor } from "@/back/servidor/validar";

export const PUT = rota("equipe", async ({ servicos, codigo, corpo }) => {
  const c = await codigo();
  const b = await corpo();
  return { pacote: await servicos.edicao.ajustar(c, autor(b?.autor), ajustes(b)) };
});
