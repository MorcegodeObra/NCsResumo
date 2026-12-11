// Ronda para Excel (R7), com as colunas do site antigo.
import { NOME_CAMPO, nomeEstado, type Vista } from "./ronda";

export function linhasRonda(vs: Vista[]): string[][] {
  const cab = ["Bloco", "Pavimento", "Serviço", "Situação na obra", NOME_CAMPO.fvs, NOME_CAMPO.fiscalizacao, "Etapa"];
  return [cab, ...vs.map(({ c, s }) => [`Bloco ${c.bloco}`, c.pavimento, c.servico, nomeEstado("obra", c.obra), nomeEstado("fvs", c.fvs), nomeEstado("fiscalizacao", c.fiscalizacao), s.t])];
}

/** Gera o .xlsx no aparelho; a biblioteca só carrega quando a pessoa pede. */
export async function baixarRonda(vs: Vista[], dia: string) {
  const XLSX = await import("xlsx");
  const livro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(livro, XLSX.utils.aoa_to_sheet(linhasRonda(vs)), "Ronda");
  XLSX.writeFile(livro, `ronda-${dia}.xlsx`);
}
