import { rota } from "@/back/servidor/rota";
import { autor, categoria } from "@/back/servidor/validar";

export const PUT = rota("equipe", async ({ servicos, codigo, corpo }) => {
  const c = await codigo();
  const b = await corpo();
  return { pacote: await servicos.edicao.definirCategoria(c, autor(b?.autor), categoria(b?.categoria)) };
});
