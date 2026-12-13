// Eixo y dos gráficos do Início (specs/011 R21): topo "redondo" e marcas inteiras.
export function topoRedondo(max: number): number {
  if (max <= 4) return 4;
  const passo = 10 ** Math.floor(Math.log10(max));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * passo >= max) return m * passo;
  return 10 * passo;
}
export const marcas = (topo: number) => [0, 0.25, 0.5, 0.75, 1].map((f) => topo * f).filter((v) => Number.isInteger(v));
