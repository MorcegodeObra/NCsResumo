import { describe, expect, it } from "vitest";
import { CELULAS } from "@/compartilhado/obra/catalogo";
import type { CelulaRonda } from "@/compartilhado/obra/tipos";
import { linhasRonda } from "./exportar";
import { vistas } from "./ronda";

const zeradas = (): CelulaRonda[] => CELULAS.map(({ fvsPadrao, ...l }) => ({ ...l, obra: 0, fvs: 0, fiscalizacao: 0, naoConformes: 0, mudouEm: null }));

describe("exportar a Ronda (R7)", () => {
  it("cabeçalho e uma linha por célula, com os nomes dos estados e a etapa", () => {
    const cs = zeradas();
    cs[0] = { ...cs[0], obra: 2, fvs: 2, naoConformes: 1 };
    const l = linhasRonda(vistas(cs, 20000));
    expect(l[0]).toEqual(["Bloco", "Pavimento", "Serviço", "Situação na obra", "FVS", "Fiscalização", "Etapa"]);
    expect(l).toHaveLength(1225);
    expect(l[1]).toEqual(["Bloco 1", cs[0].pavimento, cs[0].servico, "Pronto", "Não conforme", "Pendente", "NC qualidade"]);
  });
});
