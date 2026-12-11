import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

const css = readFileSync(new URL("./globals.css", import.meta.url), "utf8");

// O celular dá zoom ao tocar num campo com letra menor que 16 px, e a barra de baixo parece solta até tirar o zoom.
it("no celular, todo campo de formulário tem letra de 16 px", () => {
  expect(css).toMatch(/@media \(max-width: 800px\) \{\s*input, select, textarea \{ font-size:16px !important; \}/);
});
