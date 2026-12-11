import { describe, expect, it } from "vitest";
import { celulaDoPacote } from "./mapa";

// Nomes de tarefa fictícios, no formato da planilha (contracts/mapa-servicos.md).
const ligar = (tarefa: string, pavimento = "TÉRREO", bloco = "Bloco 7") => celulaDoPacote({ tarefa, bloco, pavimento });

describe("celulaDoPacote: serviço", () => {
  it.each([
    ["Execução de grauteamento da alvenaria - 15cm térreo", "Graute"], // regra 2 antes da 3
    ["Execução de alvenaria - 15cm pavto tipo", "Alvenaria"],
    ["Execução de impermeabilização com argamassa polimérica fiada de assentamento", "Alvenaria"],
    ["Instalações elétricas - tubulações de paredes (apartamentos)", "Elétrica na alvenaria"],
    ["Instalações elétricas - chumbamento de caixas de passagem e quadros", "Chumbamento de caixas e quadros"],
    ["Instalações de gás - ramal de gás", "Gás"],
    ["Instalações hidráulicas - ramais de esgoto", "Hidrossanitário"],
    ["Prumada de água fria", "Hidrossanitário"],
  ])("%s → %s", (tarefa, servico) => {
    expect(ligar(tarefa)).toEqual({ bloco: 7, pavimento: "Térreo", servico });
  });

  it.each([
    "Concretagem de radier",
    "Corte e dobra de tela soldada radier",
    "Desmontagem de formas de madeira radier",
    "Instalações elétricas no piso térreo",
    "Instalações de esgoto/pluvial/água no piso térreo",
  ])("%s → Radier, no pavimento Radier", (tarefa) => {
    expect(ligar(tarefa)).toEqual({ bloco: 7, pavimento: "Radier", servico: "Radier" });
  });

  it.each([
    "Concretagem de pre laje 2° pavto tipo",
    "Corte e dobra de tela soldada - pre laje 2 pavimento",
    "Elétrica - tubulação na laje",
    "Industrialização de laje pré moldada (produção, transporte e montagem)",
    "Forma, produção e transporte de escada pré moldada",
  ])("%s → Laje", (tarefa) => {
    expect(ligar(tarefa, "3º PAV.")).toEqual({ bloco: 7, pavimento: "3º pav.", servico: "Laje" });
  });

  it("L2: elétrica de parede e chumbamento no mesmo pavimento ficam em células diferentes", () => {
    expect(ligar("Instalações elétricas - tubulações de paredes", "2º PAV.")!.servico).toBe("Elétrica na alvenaria");
    expect(ligar("Instalações elétricas - chumbamento de caixas", "2º PAV.")!.servico).toBe("Chumbamento de caixas e quadros");
  });
});

describe("celulaDoPacote: pavimento e bloco", () => {
  it.each([
    ["TÉRREO", "Térreo"],
    ["1º Pavimento", "Térreo"], // na planilha, o térreo é o pavimento 1
    ["2º PAV.", "2º pav."],
    ["4º Pavimento", "4º pav."],
    ["COBERTURA", "Cobertura"],
  ])("%s → %s", (pav, esperado) => {
    expect(ligar("Execução de alvenaria - 15cm", pav)!.pavimento).toBe(esperado);
  });

  it("sem ligação: bloco ou pavimento fora do padrão, ou célula fora do catálogo", () => {
    expect(ligar("Execução de alvenaria", "TÉRREO", "Fundação reservatório 2")).toBeNull(); // L3
    expect(ligar("Execução de alvenaria", "TÉRREO", "Bloco 25")).toBeNull();
    expect(ligar("Execução de alvenaria", "Bloco 16 - 16")).toBeNull();
    expect(ligar("Instalações elétricas - tubulações de paredes", "COBERTURA")).toBeNull(); // elétrica só até o 4º
  });

  it("sem ligação: obras especiais, tarefa vazia e o que nenhuma regra cobre", () => {
    expect(ligar("Obras especiais - execução de alvenaria")).toBeNull();
    expect(ligar("")).toBeNull();
    expect(ligar("Fundação - estacas")).toBeNull();
    expect(ligar("Limpeza de pregas e cargas")).toBeNull(); // "gas" só como palavra
  });
});
