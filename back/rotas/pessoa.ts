import { ErroHttp } from "@/back/servidor/http";
import { rota } from "@/back/servidor/rota";

/** Muda nome, papel, situação ou senha de uma pessoa: dono ou coordenador, em quem fica abaixo (specs/011 R4, R5). */
export const PATCH = rota("coordenador", async ({ servicos, quem, params, corpo }) => {
  const id = Number((await params)?.id);
  if (!Number.isInteger(id) || id < 1) throw new ErroHttp(404, "Pessoa não encontrada.");
  const b = await corpo(2_000);
  return { pessoa: await servicos.pessoas.mudar(quem, id, { nome: b?.nome, papel: b?.papel, ativa: b?.ativa, senha: b?.senha }) };
});
