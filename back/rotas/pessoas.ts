import { rota } from "@/back/servidor/rota";

/** Tela Pessoas: só o dono (specs/011 R4). */
export const GET = rota("dono", async ({ servicos }) => ({ pessoas: await servicos.pessoas.listar() }));

export const POST = rota("dono", async ({ servicos, corpo }) => {
  const b = await corpo(2_000);
  return { pessoa: await servicos.pessoas.cadastrar({ nome: b?.nome, email: b?.email, papel: b?.papel, senha: b?.senha }) };
});
