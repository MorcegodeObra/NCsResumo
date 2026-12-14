import { rota } from "@/back/servidor/rota";

/** Tela Pessoas: dono e coordenador; o serviço confere quem fica abaixo (specs/011 R4). */
export const GET = rota("coordenador", async ({ servicos }) => ({ pessoas: await servicos.pessoas.listar() }));

export const POST = rota("coordenador", async ({ servicos, quem, corpo }) => {
  const b = await corpo(2_000);
  return { pessoa: await servicos.pessoas.cadastrar(quem, { nome: b?.nome, email: b?.email, papel: b?.papel, senha: b?.senha }) };
});
