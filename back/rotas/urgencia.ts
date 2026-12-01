import { ErroHttp } from "@/back/servidor/http";
import { rota } from "@/back/servidor/rota";

export const PUT = rota("dono", async ({ servicos, codigo, corpo }) => {
  const c = await codigo();
  const { urgente } = (await corpo()) ?? {};
  if (typeof urgente !== "boolean") throw new ErroHttp(400, "Informe se o card é urgente.");
  return { pacote: await servicos.edicao.definirUrgencia(c, urgente) };
});
