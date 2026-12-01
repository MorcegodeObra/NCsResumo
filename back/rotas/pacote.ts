import { rota } from "@/back/servidor/rota";

export const DELETE = rota("dono", async ({ servicos, codigo }) => {
  await servicos.exclusao.excluir(await codigo());
  return { ok: true };
});
