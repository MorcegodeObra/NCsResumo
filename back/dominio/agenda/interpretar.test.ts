import { describe, expect, it } from "vitest";
import { deIso, inicioDoDia } from "@/compartilhado/agenda/fuso";
import { interpretar } from "./interpretar";
import { JORNADA, tipoDaTarefa } from "./tempos";

const AGORA = deIso("2026-12-10T10:30:00-03:00"); // quinta
const HOJE = inicioDoDia("2026-12-10");
const ler = (t: string) => interpretar(t, AGORA);

describe("tabela de tempos", () => {
  it.each([
    ["Fiscalização completa de alvenaria bloco 7", 300, "fiscalizacoes"],
    ["marcação de alvenaria B3", 45, "fiscalizacoes"],
    ["medidas, esquadro e prumo", 90, "fiscalizacoes"],
    ["conferir esquadro bloco 2", 90, "fiscalizacoes"],
    ["laje bloco 4", 75, "fiscalizacoes"],
    ["Grauteamento hidraulica bloco 7 2,3 pav", 75, "fiscalizacoes"],
    ["concretagem da laje", 75, "fiscalizacoes"], // laje vem antes de concretagem
    ["concretagem pilares", 60, "fiscalizacoes"],
    ["Chumbamento B2 2°/B3 3°", 60, "fiscalizacoes"],
    ["elétrica bloco 3", 60, "fiscalizacoes"],
    ["hidráulica bloco 3", 60, "fiscalizacoes"],
    ["gás bloco 3", 60, "fiscalizacoes"],
    ["alvenaria bloco 9", 60, "fiscalizacoes"],
    ["Elétricas NCs bloco 14 térreo/2°", 45, "fiscalizacoes"],
    ["reconferir NC do bloco 2", 45, "fiscalizacoes"],
    ["treinamento da equipe", 60, "fiscalizacoes"],
    ["fichas de medição", 225, "administrativas"],
    ["montar ficha do bloco 3", 30, "administrativas"],
    ["fazer ficha", 30, "administrativas"],
    ["reunião com a engenharia", 60, "administrativas"],
    ["alinhamento com o mestre", 60, "administrativas"],
    ["organizar o próximo dia", 45, "administrativas"],
  ])("%s → %i min, %s", (texto, min, base) => {
    expect(tipoDaTarefa(texto)).toMatchObject({ minutos: min, base });
  });

  it("não reconhecida → null", () => expect(tipoDaTarefa("ligar para o fornecedor")).toBeNull());

  it("jornada de 8h às 17h com almoço das 12h às 13h", () => {
    expect(JORNADA).toEqual({ inicio: 480, fim: 1020, almoco: { inicio: 720, fim: 780 } });
  });
});

describe("interpretar", () => {
  it.each([
    ["montar ficha do bloco 3", { titulo: "Montar ficha do bloco 3", base: "administrativas", duracao: 30, dia: null, hora: null }],
    ["conferir graute bloco 8 segundo pavimento", { titulo: "Conferir graute bloco 8 segundo pavimento", base: "fiscalizacoes", duracao: 75 }],
    ["fichas de medição, 2 horas", { titulo: "Fichas de medição", base: "administrativas", duracao: 120, duracaoDita: true }],
    ["fiscalização completa de alvenaria bloco 7", { titulo: "Fiscalização completa de alvenaria bloco 7", duracao: 300 }],
    ["treinamento segunda às 14h", { titulo: "Treinamento", base: "fiscalizacoes", duracao: 60, dia: inicioDoDia("2026-12-14"), hora: 840 }],
    ["reunião hoje às 14h", { titulo: "Reunião", base: "administrativas", dia: HOJE, hora: 840 }],
    ["ligar para o fornecedor", { titulo: "Ligar para o fornecedor", base: "administrativas", duracao: 60, tipo: null }],
  ])("A: %s", (texto, esperado) => expect(ler(texto)).toMatchObject(esperado));

  it("títulos reais: pavimento não vira duração nem hora", () => {
    for (const t of ["Chumbamento B2 2°/B3 3°", "Elétricas NCs bloco 14 térreo/2°", "Grauteamento hidraulica bloco 7 2,3 pav", "Laje 2 pav bloco 5"]) {
      expect(ler(t)).toMatchObject({ titulo: t, dia: null, hora: null, duracaoDita: false });
    }
  });

  it.each([
    ["reunião amanhã", { dia: inicioDoDia("2026-12-11"), hora: null }],
    ["reunião quinta", { dia: HOJE }],
    ["reunião quarta-feira", { dia: inicioDoDia("2026-12-16") }],
    ["reunião sexta", { dia: inicioDoDia("2026-12-11") }],
    ["reunião 14/12", { dia: inicioDoDia("2026-12-14") }],
    ["reunião dia 5/1", { dia: inicioDoDia("2027-01-05") }],
    ["reunião às 9 e meia", { dia: HOJE, hora: 570 }],
    ["reunião 14:30", { dia: HOJE, hora: 870 }],
    ["reunião às 15h45", { hora: 945 }],
    ["reunião as 9", { hora: 540 }],
    ["reunião 16h", { hora: 960 }],
  ])("dia e hora: %s", (texto, esperado) => expect(ler(texto)).toMatchObject({ titulo: "Reunião", ...esperado }));

  it.each([
    ["ligar 40 min", 40],
    ["ligar, 40 minutos", 40],
    ["ligar uma hora e meia", 90],
    ["ligar 1 hora e meia", 90],
    ["ligar meia hora", 30],
    ["ligar duas horas", 120],
    ["ligar 1,5 horas", 90],
    ["ligar 2 horas e 15 minutos", 135],
  ])("duração: %s", (texto, min) => expect(ler(texto)).toMatchObject({ titulo: "Ligar", duracao: min, duracaoDita: true }));

  it("tudo junto", () => {
    expect(ler("Fichas de medição amanhã às 8h, 3 horas")).toMatchObject({
      titulo: "Fichas de medição",
      duracao: 180,
      dia: inicioDoDia("2026-12-11"),
      hora: 480,
    });
  });
});
