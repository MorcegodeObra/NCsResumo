import { describe, expect, it } from "vitest";
import { CELULAS } from "@/compartilhado/obra/catalogo";
import { CELULAS_ANTIGAS } from "./catalogoAntigo";
import { lerBackup } from "./ler-redis";

const ALV = "Execução de alvenaria - 15cm pavto tipo";
const CONC_LAJE = "Concretagem de pre laje 2° pavto tipo a/d e pavimento tipo a";
const ler = (backup: Record<string, unknown>) => lerBackup(backup, CELULAS_ANTIGAS, CELULAS);
const achar = (r: ReturnType<typeof lerBackup>, bloco: number, pavimento: string, servico: string) =>
  r.celulas.find((c) => c.bloco === bloco && c.pavimento === pavimento && c.servico === servico);

describe("lerBackup (formato do Redis, plan.md) para o catálogo novo", () => {
  it("três dígitos (formato antigo) e formato novo com contador e dia", () => {
    const r = ler({ [`Bloco 1|2º pav.|${ALV}`]: "210", [`Bloco 2|2º pav.|${ALV}`]: "2202|19999" });
    expect(achar(r, 1, "2º pav.", "Alvenaria")).toMatchObject({ obra: 2, fvs: 1, fiscalizacao: 0, naoConformes: 0, mudouEm: null });
    // dia 19999 = 03/10/2024, ao meio-dia de São Paulo
    expect(achar(r, 2, "2º pav.", "Alvenaria")).toMatchObject({ obra: 2, fvs: 2, fiscalizacao: 0, naoConformes: 2, mudouEm: "2024-10-03T15:00:00.000Z" });
    expect(r).toMatchObject({ lidas: 2, padroes: 1222, desconhecidas: [] });
  });

  it("backup vazio: as 1.296 células novas; o que veio do site antigo mantém o FVS padrão", () => {
    const r = ler({});
    expect(r.celulas).toHaveLength(1296);
    expect(r.padroes).toBe(1224);
    expect(achar(r, 1, "Radier", "Radier")).toMatchObject({ obra: 0, fvs: 1, fiscalizacao: 0 }); // padrão 1 da concretagem do radier
    expect(achar(r, 1, "2º pav.", "Alvenaria")).toMatchObject({ obra: 0, fvs: 0 });
    expect(achar(r, 1, "Térreo", "Gás")).toMatchObject({ obra: 0, fvs: 0, fiscalizacao: 0, naoConformes: 0, mudouEm: null }); // serviço novo
  });

  it("serviços juntados: Radier e Laje ficam com o estado da concretagem; os outros são descartados", () => {
    const r = ler({
      "Bloco 1|2º pav.|Pré laje com armadura negativa": "222",
      [`Bloco 1|3º pav.|${CONC_LAJE}`]: "211",
      "Bloco 1|Radier|Concretagem de radier": "1",
      "Bloco 1|Térreo|Instalações de esgoto/pluvial/água no piso térreo": "200",
    });
    expect(achar(r, 1, "2º pav.", "Laje")).toMatchObject({ obra: 0, fvs: 0 });
    expect(achar(r, 1, "3º pav.", "Laje")).toMatchObject({ obra: 2, fvs: 1, fiscalizacao: 1 });
    expect(r.desconhecidas).toEqual(["Bloco 1|Radier|Concretagem de radier = 1"]);
    expect(achar(r, 1, "Térreo", "Hidrossanitário")).toMatchObject({ obra: 0 }); // o do piso foi para o Radier, que segue a concretagem
  });

  it("chave fora do catálogo antigo ou valor estranho vão para desconhecidas, sem gravar nada delas", () => {
    const r = ler({ "Bloco 99|2º pav.|X": "210", [`Bloco 1|2º pav.|${ALV}`]: "abc", lixo: "1" });
    expect(r.desconhecidas).toEqual(["Bloco 99|2º pav.|X", `Bloco 1|2º pav.|${ALV} = abc`, "lixo"]);
    expect(achar(r, 1, "2º pav.", "Alvenaria")).toMatchObject({ obra: 0, fvs: 0 });
  });
});
