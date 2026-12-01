import { rota } from "@/back/servidor/rota";
import { autor, listaIds } from "@/back/servidor/validar";

export const POST = rota("equipe", async ({ servicos, codigo, corpo }) => {
  const c = await codigo();
  const b = await corpo();
  return { pacote: await servicos.marcacoes.marcar(c, autor(b?.autor), listaIds(b?.ncs)) };
});

export const DELETE = rota("equipe", async ({ servicos, codigo, corpo }) => {
  const c = await codigo();
  const b = await corpo();
  return { pacote: await servicos.marcacoes.desmarcar(c, autor(b?.autor), listaIds(b?.ncs)) };
});
