// Uma sugestão de tarefa (specs/010): o mesmo nome curto na coluna da agenda, na ficha e na célula da Ronda.
// O serviço vem primeiro ("NCs Alvenaria · B3 3º pav"), para as parecidas darem o tempo previsto.
import type { PacoteVisao } from "../dominio/tipos";
import type { LocalRonda } from "../obra/tipos";
import type { Sugestao } from "./tipos";

const lista = new Intl.ListFormat("pt-BR", { type: "conjunction" });
// "Bloco 3" → "B3"; "3º PAV." e "3º pav." → "3º pav"; "TÉRREO" → "Térreo".
const bloco = (b: string) => b.replace(/^bloco\s*/i, "B");
const pavimento = (p: string) => {
  const t = p.replace(/\.$/, "").toLowerCase();
  return t.charAt(0).toUpperCase() + t.slice(1);
};

/** Visita às NCs de pacotes do mesmo bloco e pavimento, com o menor prazo. */
export const sugestaoNcs = (ps: PacoteVisao[]): Sugestao => ({
  texto: `NCs ${lista.format([...new Set(ps.map((p) => p.tarefa))])} · ${bloco(ps[0].bloco)} ${pavimento(ps[0].pavimento)}`,
  prazo: ps.map((p) => p.prazo).filter((d): d is string => !!d).sort()[0] ?? null,
  ligacao: { codigos: ps.map((p) => p.codigo) },
});

/** No Radier, o pavimento repetiria o serviço: "FVS Radier · B1". */
export const sugestaoFvs = ({ bloco: b, pavimento: p, servico }: LocalRonda): Sugestao => ({
  texto: `FVS ${servico} · B${b}${p === servico ? "" : ` ${pavimento(p)}`}`,
  prazo: null,
  ligacao: { celula: { bloco: b, pavimento: p, servico } },
});
