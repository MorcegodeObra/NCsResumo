import { rota } from "@/back/servidor/rota";
import { listaIds } from "@/back/servidor/validar";

export const POST = rota("equipe", async ({ servicos, codigo, corpo, quem }) => {
  const c = await codigo();
  const b = await corpo();
  return { pacote: await servicos.marcacoes.marcar(c, quem.nome, listaIds(b?.ncs)) };
});

export const DELETE = rota("equipe", async ({ servicos, codigo, corpo, quem }) => {
  const c = await codigo();
  const b = await corpo();
  return { pacote: await servicos.marcacoes.desmarcar(c, quem.nome, listaIds(b?.ncs)) };
});
