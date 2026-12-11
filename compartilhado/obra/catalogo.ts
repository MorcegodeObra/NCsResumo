// Catálogo da Ronda (specs/009, revisão de 11/12/2026): blocos 1 a 24, cada serviço com os pavimentos em que existe.
// O do site antigo, com 20 serviços, ficou só para a migração (back/dominio/ronda/catalogoAntigo.ts).
// Sem imports de valor: o roteiro de migração roda este arquivo no Node.
import type { LocalRonda } from "./tipos";

export const PAVIMENTOS = ["Radier", "Térreo", "2º pav.", "3º pav.", "4º pav.", "Cobertura"];
export const BLOCOS = Array.from({ length: 24 }, (_, i) => i + 1);

const TERREO_A_COBERTURA = [1, 2, 3, 4, 5];
const TERREO_AO_4 = [1, 2, 3, 4];
// Na ordem da obra; é também a ordem da tela "Por serviço".
const S: [nome: string, pavimentos: number[]][] = [
  ["Radier", [0]], // formas, tela, concretagem, desforma, elétrica e hidrossanitário do piso
  ["Laje", [2, 3, 4, 5]], // pré-laje, tela, elétrica da laje, industrialização, escada e concretagem
  ["Alvenaria", TERREO_A_COBERTURA], // com a impermeabilização da fiada de assentamento
  ["Elétrica na alvenaria", TERREO_A_COBERTURA],
  ["Chumbamento de caixas e quadros", TERREO_AO_4],
  ["Graute", TERREO_A_COBERTURA],
  ["Gás", TERREO_AO_4],
  ["Hidrossanitário", TERREO_AO_4], // ramais e prumadas
  ["Shaft", TERREO_AO_4],
  ["Reboco interno", TERREO_AO_4],
  ["Reboco externo", TERREO_A_COBERTURA], // na Cobertura, o emboço depois do graute
  ["Cerâmica", TERREO_AO_4],
  ["Textura da fachada", TERREO_A_COBERTURA],
];
export const SERVICOS = S.map(([nome]) => nome);

/** As 1.296 células, por bloco, pavimento e serviço. */
export const CELULAS: LocalRonda[] = BLOCOS.flatMap((bloco) =>
  PAVIMENTOS.flatMap((pavimento, p) => S.flatMap(([servico, pavs]) => (pavs.includes(p) ? [{ bloco, pavimento, servico }] : []))),
);

export const chave = (c: LocalRonda) => `${c.bloco}|${c.pavimento}|${c.servico}`;
const DO_CATALOGO = new Set(CELULAS.map(chave));
export const noCatalogo = (c: LocalRonda) => DO_CATALOGO.has(chave(c));
