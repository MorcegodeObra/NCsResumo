// Uma sugestão de tarefa (specs/010): o mesmo texto na coluna da agenda, na ficha e na célula da Ronda.
import type { PacoteVisao } from "../dominio/tipos";
import type { LocalRonda } from "../obra/tipos";
import type { Sugestao } from "./tipos";

/** Visita às NCs de pacotes do mesmo bloco e pavimento, com o menor prazo. */
export const sugestaoNcs = (ps: PacoteVisao[]): Sugestao => ({
  texto: `Verificar NCs do ${ps[0].bloco} · ${ps[0].pavimento} (${[...new Set(ps.map((p) => p.tarefa))].join(", ")})`,
  prazo: ps.map((p) => p.prazo).filter((d): d is string => !!d).sort()[0] ?? null,
  ligacao: { codigos: ps.map((p) => p.codigo) },
});

export const sugestaoFvs = ({ bloco, pavimento, servico }: LocalRonda): Sugestao => ({
  texto: `FVS de ${servico} no Bloco ${bloco}, ${pavimento}`,
  prazo: null,
  ligacao: { celula: { bloco, pavimento, servico } },
});
