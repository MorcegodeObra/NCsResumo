import { describe, expect, it } from "vitest";
import { CELULAS } from "@/compartilhado/obra/catalogo";
import { lerBackup } from "./ler-redis";

const ALV = "Execução de alvenaria - 15cm pavto tipo";
const achar = (r: ReturnType<typeof lerBackup>, bloco: number, pavimento: string, servico: string) =>
  r.celulas.find((c) => c.bloco === bloco && c.pavimento === pavimento && c.servico === servico);

describe("lerBackup (formato do Redis, plan.md)", () => {
  it("três dígitos (formato antigo) e formato novo com contador e dia", () => {
    const r = lerBackup({ [`Bloco 1|2º pav.|${ALV}`]: "210", [`Bloco 2|2º pav.|${ALV}`]: "2202|19999" }, CELULAS);
    expect(achar(r, 1, "2º pav.", ALV)).toMatchObject({ obra: 2, fvs: 1, fiscalizacao: 0, naoConformes: 0, mudouEm: null });
    // dia 19999 = 03/10/2024, ao meio-dia de São Paulo
    expect(achar(r, 2, "2º pav.", ALV)).toMatchObject({ obra: 2, fvs: 2, fiscalizacao: 0, naoConformes: 2, mudouEm: "2024-10-03T15:00:00.000Z" });
    expect(r.desconhecidas).toEqual([]);
  });

  it("backup vazio: as 1.224 células, com FVS OK nas 260 do padrão", () => {
    const r = lerBackup({}, CELULAS);
    expect(r.celulas).toHaveLength(1224);
    expect(r.padroes).toBe(1224);
    expect(r.celulas.filter((c) => c.fvs === 1)).toHaveLength(260);
    expect(achar(r, 1, "Radier", "Concretagem de radier")).toMatchObject({ obra: 0, fvs: 1, fiscalizacao: 0 }); // padrão 1
    expect(achar(r, 1, "2º pav.", ALV)).toMatchObject({ obra: 0, fvs: 0 }); // padrão 0
  });

  it("chave fora do catálogo ou valor estranho vão para desconhecidas, sem gravar nada delas", () => {
    const r = lerBackup({ "Bloco 99|2º pav.|X": "210", [`Bloco 1|2º pav.|${ALV}`]: "abc", lixo: "1" }, CELULAS);
    expect(r.desconhecidas).toEqual(["Bloco 99|2º pav.|X", `Bloco 1|2º pav.|${ALV} = abc`, "lixo"]);
    expect(achar(r, 1, "2º pav.", ALV)).toMatchObject({ obra: 0, fvs: 0 });
  });
});
