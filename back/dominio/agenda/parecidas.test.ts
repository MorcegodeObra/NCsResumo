import { describe, expect, it } from "vitest";
import { duracaoParecida } from "./parecidas";

const H = (titulo: string, duracao: number) => ({ titulo, duracao });

describe("duracaoParecida", () => {
  it("ignora número, acento e palavra curta: bloco 3 e bloco 5 são a mesma tarefa", () => {
    expect(duracaoParecida("Montar ficha do bloco 5", [H("Montar ficha do bloco 3", 40)])).toEqual({ duracao: 40, vezes: 1 });
    expect(duracaoParecida("conferir graute bloco 8 segundo pavimento", [H("Conferir graute bloco 2 terceiro pavimento", 90)])).toEqual({ duracao: 90, vezes: 1 });
  });

  it("usa a mediana das parecidas, arredondada a 5 min", () => {
    const h = [H("Ligar para o fornecedor", 20), H("ligar pro fornecedor de aço", 30), H("Ligar fornecedor", 100), H("Reunião de obra", 60)];
    expect(duracaoParecida("ligar para o fornecedor", h)).toEqual({ duracao: 30, vezes: 3 });
    expect(duracaoParecida("x", [H("a", 22), H("a", 23)])).toBeNull(); // sem palavra que conte
    expect(duracaoParecida("ligar fornecedor", [H("ligar fornecedor", 22), H("ligar fornecedor", 23)])).toEqual({ duracao: 25, vezes: 2 });
  });

  it("sem nada parecido, null", () => {
    expect(duracaoParecida("Treinamento de segurança", [H("Montar ficha", 30)])).toBeNull();
    expect(duracaoParecida("Treinamento", [])).toBeNull();
  });
});
