import { expect, it } from "vitest";
import ref from "@/specs/009-ronda-no-app/referencia/catalogo.json";
import { CELULAS_ANTIGAS as CELULAS, SERVICOS_ANTIGOS as SERVICOS } from "./catalogoAntigo";
import { PAVIMENTOS, chave } from "@/compartilhado/obra/catalogo";

it("catálogo antigo (só para a migração): as 1.224 células são as do site antigo, na mesma ordem e com o mesmo FVS padrão", () => {
  const antigas = ref.i.map(([b, p, s, f]) => ({ bloco: (b as number) + 1, pavimento: p, servico: ref.s[s as number], fvsPadrao: f === 0 ? 1 : 0 }));
  expect(CELULAS).toHaveLength(1224);
  expect(CELULAS).toEqual(antigas);
  expect(CELULAS.filter((c) => c.fvsPadrao === 1)).toHaveLength(260);
  expect(SERVICOS).toEqual(ref.s);
  expect(PAVIMENTOS).toEqual(["Radier", "Térreo", "2º pav.", "3º pav.", "4º pav.", "Cobertura"]);
  expect(new Set(CELULAS.map(chave)).size).toBe(1224);
});
