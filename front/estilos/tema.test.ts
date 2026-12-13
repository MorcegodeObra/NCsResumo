import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Contraste WCAG dos pares texto/fundo nos dois temas (specs/011 R13, contracts/tema.md).
const css = readFileSync(new URL("./globals.css", import.meta.url), "utf8");
const bloco = (inicio: string) => {
  const i = css.indexOf(inicio);
  return css.slice(i, css.indexOf("}", i));
};
const ler = (texto: string) => Object.fromEntries([...texto.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})\b/gi)].map(([, n, v]) => [n, v.toLowerCase()]));
const claro = ler(bloco(":root {"));
const escuro = { ...claro, ...ler(bloco(':root:not([data-tema="claro"]) {')) };

const luz = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contraste = (a: string, b: string) => {
  const [l1, l2] = [luz(a), luz(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};

const PARES: [texto: string, fundo: string][] = [
  ["texto", "fundo"], ["texto", "superficie"], ["texto", "superficie-2"], ["texto-2", "superficie"], ["texto-2", "fundo"],
  ["titulo", "superficie"], ["titulo", "fundo"], ["sobre-acento", "acento"],
  ["txt-vermelho", "tint-vermelho"], ["txt-amarelo", "tint-amarelo"], ["txt-verde", "tint-verde"],
  ["txt-azul", "tint-azul"], ["txt-roxo", "tint-roxo"], ["txt-laranja", "tint-laranja"],
  ["txt-vermelho", "superficie"], ["txt-verde", "superficie"], ["azul-t", "azul"], ["roxo-t", "roxo"],
];

describe.each([["claro", claro], ["escuro", escuro]])("tema %s", (_, t) => {
  it.each(PARES)("%s sobre %s: pelo menos 4,5:1", (a, b) => {
    expect(t[a], a).toBeDefined();
    expect(t[b], b).toBeDefined();
    expect(contraste(t[a], t[b])).toBeGreaterThanOrEqual(4.5);
  });
  it("foco e bordas de campo: pelo menos 3:1 sobre a superfície", () => {
    expect(contraste(t["foco"], t["superficie"])).toBeGreaterThanOrEqual(3);
    expect(contraste(t["borda-forte"], t["superficie"])).toBeGreaterThanOrEqual(3);
  });
});

it("a impressão usa o claro: o escuro só vale na tela (R14)", () => {
  expect(css).toMatch(/@media screen \{\s*:root:not\(\[data-tema="claro"\]\)/);
});
