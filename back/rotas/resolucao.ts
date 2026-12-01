import { rota } from "@/back/servidor/rota";
import { textoResolucao } from "@/back/servidor/validar";

export const PUT = rota("dono", async ({ servicos, codigo, corpo }) => {
  const c = await codigo();
  const b = await corpo();
  return { pacote: await servicos.edicao.definirResolucao(c, textoResolucao(b?.texto)) };
});
