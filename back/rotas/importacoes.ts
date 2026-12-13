import { rota } from "@/back/servidor/rota";
import { LIMITE_BYTES_IMPORTACAO, validarCargaImportacao } from "@/back/servidor/validar";

export const POST = rota("equipe", async ({ servicos, corpo, quem }) => {
  const b = await corpo(LIMITE_BYTES_IMPORTACAO, "A importação passa de 3 MB.");
  return { contagens: await servicos.importacao.importar(quem.nome, validarCargaImportacao(b)) };
});
