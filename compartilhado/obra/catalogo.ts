// Catálogo da Ronda (specs/009): blocos 1 a 24, cada serviço com os pavimentos em que existe.
// Gerado de referencia/catalogo.json; o teste confere as 1.224 células. Sem imports de valor: o roteiro
// de migração roda este arquivo no Node.
import type { LocalRonda } from "./tipos";

export const PAVIMENTOS = ["Radier", "Térreo", "2º pav.", "3º pav.", "4º pav.", "Cobertura"];
export const BLOCOS = Array.from({ length: 24 }, (_, i) => i + 1);

const S: [nome: string, pavimentos: number[]][] = [
  ["Concretagem de pre laje 2° pavto tipo a/d e pavimento tipo a", [2, 3, 4, 5]],
  ["Concretagem de radier", [0]],
  ["Corte e dobra de tela soldada - pre laje 2 pavimento", [3, 4, 5]],
  ["Corte e dobra de tela soldada radier", [0]],
  ["Desmontagem de formas de madeira radier", [0]],
  ["Elétrica - tubulação na laje", [2, 3, 4, 5]],
  ["Execução de alvenaria - 15cm pavto tipo", [2, 3, 4, 5]],
  ["Execução de alvenaria - 15cm térreo", [1]],
  ["Execução de grauteamento da alvenaria - 15cm pavto tipo", [2, 3, 4, 5]],
  ["Execução de grauteamento da alvenaria - 15cm térreo", [1]],
  ["Execução de impermeabilização com argamassa polimérica fiada de assentamento térreo", [1]],
  ["Forma, produção e transporte de escada pré moldada", [2, 3, 4, 5]],
  ["Industrialização de escada pré moldada", [2, 3, 4, 5]],
  ["Industrialização de laje pré moldada (produção, transporte e montagem)", [2, 3, 4, 5]],
  ["Instalações de esgoto/pluvial/água no piso térreo", [1]],
  ["Instalações elétricas - chumbamento de caixas de passagem e quadros", [1, 2]],
  ["Instalações elétricas - tubulações de paredes (apartamentos)", [1, 2, 3, 4, 5]],
  ["Instalações elétricas no piso térreo", [1]],
  ["Montagem de formas de madeira radier", [0]],
  ["Pré laje com armadura negativa", [2, 3, 4, 5]],
];
export const SERVICOS = S.map(([nome]) => nome);

// Células que no site antigo nascem com FVS OK (4º campo 0 no catálogo), por "serviço|pavimento": os blocos.
// Só a migração usa: no site antigo esse padrão não fica no Redis (plan.md, "Formato do Redis").
const FVS_OK: Record<string, number[]> = {
  "1|0": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14, 15, 17, 21, 22, 23, 24],
  "3|0": [1, 3, 4, 5, 6, 7, 9, 10, 11, 13, 14, 15, 21, 22, 23, 24],
  "4|0": [4, 6, 7, 8, 9, 10, 11, 13, 14, 15, 21, 22, 23, 24],
  "18|0": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14, 15, 17, 18, 21, 22, 23, 24],
  "7|1": [2, 3, 4, 5, 6, 7, 8, 9, 13, 14, 15, 21, 24],
  "9|1": [2, 3, 4, 5, 6, 7, 8, 14, 15, 23, 24],
  "10|1": [2, 3, 4, 5, 6, 7, 8, 9, 10, 14, 15, 21, 22, 23, 24],
  "14|1": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14, 15, 17, 18, 21, 22, 23, 24],
  "15|1": [3, 5, 6, 7],
  "16|1": [2, 3, 4, 5, 6, 7, 8, 9, 11, 14, 15, 23, 24],
  "17|1": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14, 15, 17, 18, 21, 22, 23, 24],
  "0|2": [4, 6, 7, 14, 23],
  "5|2": [2, 3, 4, 5, 6, 7, 23, 24],
  "6|2": [3, 4, 5, 6, 14],
  "8|2": [3, 4, 5, 6, 7, 14],
  "11|2": [2, 3, 4, 5, 6, 7, 14, 23, 24],
  "12|2": [2, 3, 4, 5, 6, 7, 14, 23, 24],
  "13|2": [2, 3, 4, 5, 6, 7, 14, 23],
  "15|2": [3, 5, 6],
  "16|2": [3, 4, 5, 6, 7, 14],
  "19|2": [2, 3, 4, 5, 6, 7, 14, 24],
  "0|3": [4, 6],
  "2|3": [4, 6],
  "5|3": [3, 4, 5, 6],
  "6|3": [5],
  "8|3": [5],
  "11|3": [3, 4, 5, 6],
  "12|3": [3, 4, 5, 6],
  "13|3": [3, 4, 5, 6],
  "16|3": [3, 5],
  "19|3": [3, 4, 5, 6],
};

export interface CelulaCatalogo extends LocalRonda {
  fvsPadrao: 0 | 1;
}

/** As 1.224 células, por bloco, pavimento e serviço, na ordem do site antigo. */
export const CELULAS: CelulaCatalogo[] = BLOCOS.flatMap((bloco) =>
  PAVIMENTOS.flatMap((pavimento, p) =>
    S.flatMap(([servico, pavs], s) =>
      pavs.includes(p) ? [{ bloco, pavimento, servico, fvsPadrao: FVS_OK[`${s}|${p}`]?.includes(bloco) ? (1 as const) : (0 as const) }] : [],
    ),
  ),
);

export const chave = (c: LocalRonda) => `${c.bloco}|${c.pavimento}|${c.servico}`;
const DO_CATALOGO = new Set(CELULAS.map(chave));
export const noCatalogo = (c: LocalRonda) => DO_CATALOGO.has(chave(c));
