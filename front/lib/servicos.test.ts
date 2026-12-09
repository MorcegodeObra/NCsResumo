import { describe, expect, it } from "vitest";
import { servico } from "@/compartilhado/dominio/normalizar";
import { grupoDoServico } from "./servicos";

describe("grupoDoServico", () => {
  it.each([
    ["4826 - SERVIÇO DE EXECUÇÃO DE ALVENARIA - 15CM TÉRREO", "Alvenaria"],
    ["4827 - SERVIÇO DE EXECUÇÃO DE GRAUTEAMENTO DA ALVENARIA - 15CM TÉRREO", "Graute"],
    ["4787 - SERVIÇO DE CONCRETAGEM DE PRE LAJE 2° PAVTO TIPO A/D - INCLUSO", "Concretagem"],
    ["4699 - SERVIÇO DE LANÇAMENTO DE CONCRETO - OBRAS ESPECIAIS", "Concretagem"],
    ["4784 - INDUSTRIALIZAÇÃO DE LAJE PRÉ MOLDADA (PRODUÇÃO)", "Industrialização"],
    ["4783 - INDUSTRIALIZAÇÃO DE ESCADA PRÉ MOLDADA - BLOCO", "Industrialização"],
    ["6393 - SERVIÇO DE INSTALAÇÕES ELÉTRICAS - CHUMBAMENTO DE CAIXAS", "Elétrica"],
    ["6388 - SERVIÇO DE INSTALAÇÕES ELÉTRICAS - TUBULAÇÕES DE PAREDES (APARTAMENTOS)", "Elétrica"],
    ["4786 - SERVIÇO EXECUÇÃO DE PRÉ LAJE COM ARMADURA NEGATIVA", "Pré laje com armadura negativa"],
  ])("%s → %s", (tarefa, grupo) => expect(grupoDoServico(servico(tarefa))).toBe(grupo));
});
