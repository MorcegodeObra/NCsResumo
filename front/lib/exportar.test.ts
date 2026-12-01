import { describe, expect, it } from "vitest";
import { pacoteVisao } from "@/front/testes/visao";
import { pacotesParaCSV, pacotesParaTexto, pacotesParaWhatsApp } from "./exportar";

const fisc = pacoteVisao({ resolucao: "1. demolir\n2. refazer" });
const fvs = pacoteVisao({ codigo: "100002", origem: "fvs", coluna: "corrigido", bloco: "BLOCO 12", equipes: "", prazo: null, linhas: [{ texto: 'Vão de 2" torto', ncs: ["1"] }] });
const concluido = pacoteVisao({ codigo: "100003", coluna: "concluido", bloco: "Bloco 99" });

describe("pacotesParaCSV (contracts/exportacao.md)", () => {
  it("BOM, ;, CRLF, aspas, cabeçalho e colunas B a L; só Aberto e Corrigido", () => {
    expect(pacotesParaCSV([fisc, concluido, fvs])).toBe(
      "﻿" +
        '"Origem";"Empresa";"Bloco";"Pavimento";"Serviço";"Resumo das NCs";"Prazo";"Etapa";"Situação (0/1/2)";"Reconferências (0-3)";"Possível resolução"\r\n' +
        '"Fiscalização";"ALFA";"1";"3º PAV.";"Alvenaria";"Esquadro entre alvenarias (AP 1-2, HALL A-B) ×2\nPlanicidade (AP 8)";"21/10/2026";"Aguardando NCs Fiscalização";"0";"0";"1. demolir\n2. refazer"\r\n' +
        '"Qualidade";"";"12";"3º PAV.";"Alvenaria";"Vão de 2"" torto";"";"Aguardando NCs Qualidade";"0";"0";""',
    );
  });
});

describe("pacotesParaTexto", () => {
  it("formato do quadro, separado por traços; só Aberto e Corrigido", () => {
    expect(pacotesParaTexto([fisc, concluido, fvs])).toBe(
      [
        "ORIGEM: FISCALIZAÇÃO  |  EMPRESA: ALFA",
        "Bloco 1 · 3º PAV.",
        "Alvenaria",
        "- Esquadro entre alvenarias (AP 1-2, HALL A-B) ×2",
        "- Planicidade (AP 8)",
        "PRAZO: 21/10  |  RESPONSÁVEL: ALFA  |  RECONFERIDA: □ □ □",
        "",
        "--------------------",
        "",
        "ORIGEM: QUALIDADE",
        "BLOCO 12 · 3º PAV.",
        "Alvenaria",
        '- Vão de 2" torto',
        "PRAZO: __/__  |  RESPONSÁVEL: ________  |  RECONFERIDA: □ □ □",
      ].join("\n"),
    );
  });
});

describe("pacotesParaWhatsApp", () => {
  it("mensagem didática para o grupo: título com data, um bloco por card, numerado; só Aberto e Corrigido", () => {
    expect(pacotesParaWhatsApp([fisc, concluido, fvs].map((p) => ({ ...p, urgente: true })), "NCs urgentes", new Date(2026, 10, 27))).toBe(
      [
        "🔥 *NCs urgentes — 27/11/2026*",
        "2 cards",
        "",
        "*1. Bloco 1 · 3º PAV.*",
        "🔧 Alvenaria · ALFA",
        "📋 Fiscalização · ⏰ prazo 21/10",
        "• Esquadro entre alvenarias (AP 1-2, HALL A-B) ×2",
        "• Planicidade (AP 8)",
        "💡 _Possível resolução:_",
        "1. demolir",
        "2. refazer",
        "",
        "*2. BLOCO 12 · 3º PAV.*",
        "🔧 Alvenaria",
        "📋 Qualidade",
        '• Vão de 2" torto',
      ].join("\n"),
    );
  });

  it("um card só fica no singular", () => {
    expect(pacotesParaWhatsApp([fvs], "NCs do dia", new Date(2026, 10, 27)).split("\n").slice(0, 2)).toEqual(["📋 *NCs do dia — 27/11/2026*", "1 card"]);
  });
});
