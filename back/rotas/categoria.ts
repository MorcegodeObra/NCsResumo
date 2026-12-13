import { rota } from "@/back/servidor/rota";
import { categoria } from "@/back/servidor/validar";

export const PUT = rota("equipe", async ({ servicos, codigo, corpo, quem }) => {
  const c = await codigo();
  const b = await corpo();
  return { pacote: await servicos.edicao.definirCategoria(c, quem.nome, categoria(b?.categoria)) };
});
