import { expect, it } from "vitest";
import { marcas, topoRedondo } from "./escala";

it("topo redondo acima do máximo e marcas inteiras", () => {
  expect([0, 3, 4, 7, 12, 37, 180, 1000].map(topoRedondo)).toEqual([4, 4, 4, 10, 20, 50, 200, 1000]);
  expect(marcas(4)).toEqual([0, 1, 2, 3, 4]);
  expect(marcas(10)).toEqual([0, 5, 10]);
  expect(marcas(200)).toEqual([0, 50, 100, 150, 200]);
});
