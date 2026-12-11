import { rota } from "@/back/servidor/rota";
import { ErroHttp } from "@/back/servidor/http";
import { autor } from "@/back/servidor/validar";
import type { CampoRonda, Estado } from "@/compartilhado/obra/tipos";

const CAMPOS: CampoRonda[] = ["obra", "fvs", "fiscalizacao"];
const texto = (v: unknown) => typeof v === "string" && v.length > 0 && v.length <= 120;

/** Muda um campo de uma célula da Ronda (contracts/api.md). Só o dono. */
export const PUT = rota("dono", async ({ servicos, corpo }) => {
  const b = await corpo();
  const quem = autor(b?.autor);
  if (!Number.isInteger(b?.bloco) || b.bloco < 1 || b.bloco > 24 || !texto(b?.pavimento) || !texto(b?.servico))
    throw new ErroHttp(400, "Célula da Ronda inválida.");
  if (!CAMPOS.includes(b?.campo) || ![0, 1, 2].includes(b?.valor)) throw new ErroHttp(400, "Campo ou valor da Ronda inválido.");
  const local = { bloco: b.bloco as number, pavimento: b.pavimento as string, servico: b.servico as string };
  return { celula: await servicos.ronda.mudar(quem, local, b.campo as CampoRonda, b.valor as Estado) };
});
