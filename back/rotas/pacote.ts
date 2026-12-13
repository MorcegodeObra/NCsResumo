import { rota } from "@/back/servidor/rota";

export const DELETE = rota("dono", async ({ servicos, codigo, quem }) => {
  await servicos.exclusao.excluir(await codigo(), quem.nome);
  return { ok: true };
});
