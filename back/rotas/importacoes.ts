import { rota } from "@/back/servidor/rota";
import { autor, LIMITE_BYTES_IMPORTACAO, validarCargaImportacao } from "@/back/servidor/validar";

export const POST = rota("equipe", async ({ servicos, corpo }) => {
  const b = await corpo(LIMITE_BYTES_IMPORTACAO, "A importação passa de 3 MB.");
  const quem = autor(b?.autor);
  return { contagens: await servicos.importacao.importar(quem, validarCargaImportacao(b)) };
});
