// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import { aplicarTema, lerTema, SCRIPT_TEMA } from "./tema";

afterEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset.tema;
});

it("sem escolha, escuro; a escolha fica guardada e vai para o <html> (V1)", () => {
  expect(lerTema()).toBe("escuro");
  aplicarTema("claro");
  expect(lerTema()).toBe("claro");
  expect(document.documentElement.dataset.tema).toBe("claro");
  aplicarTema("escuro");
  expect(lerTema()).toBe("escuro");
});

it("o script do <head> aplica o claro guardado antes de o React montar", () => {
  localStorage.setItem("nc-tema", "claro");
  new Function(SCRIPT_TEMA)();
  expect(document.documentElement.dataset.tema).toBe("claro");
});
