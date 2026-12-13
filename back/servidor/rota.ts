import "server-only";
import { NextRequest, NextResponse } from "next/server";
import type { Papel } from "@/compartilhado/dominio/tipos";
import { erroResposta, lerCorpo } from "./http";
import { servicos, type Servicos } from "./servicos";
import { exigirPapel, lerSessao, NOME_COOKIE, type Quem } from "./sessao";
import { codigoDaRota, idNcDaRota } from "./validar";

type Contexto = { params: Promise<any> };

/** O que a rota recebe pronto; código, NC e corpo são lidos quando ela pede, na ordem em que pede. */
export interface Pedido {
  req: NextRequest;
  papel: Papel;
  /** Quem está logado: a autoria de toda mudança vem daqui, nunca do corpo (specs/011 R11). */
  quem: Quem;
  servicos: Servicos;
  codigo(): Promise<string>;
  idNc(): Promise<string>;
  /** Parâmetros crus da URL, para a rota validar. */
  params: Promise<any>;
  corpo(limite?: number, mensagem?: string): Promise<any>;
}

/**
 * O que toda rota repete: exige o papel, monta os serviços e transforma erro em resposta (contracts/api.md).
 * A rota devolve o corpo JSON (200) ou uma Response pronta.
 */
export function rota(papelMinimo: Papel, fazer: (p: Pedido) => Promise<unknown>) {
  return async (req: NextRequest, ctx: Contexto = { params: Promise.resolve({}) }): Promise<Response> => {
    try {
      let s: Servicos | undefined;
      const sessao = lerSessao(req.cookies.get(NOME_COOKIE)?.value);
      // Sem cookie válido nem abre o banco; com ele, confere a pessoa a cada pedido (R9).
      const quem = exigirPapel(sessao && (await (s ??= servicos()).pessoas.daSessao(sessao)), papelMinimo);
      const r = await fazer({
        req,
        papel: quem.papel,
        quem,
        get servicos() {
          return (s ??= servicos());
        },
        codigo: () => codigoDaRota(ctx),
        idNc: () => idNcDaRota(ctx),
        params: ctx.params,
        corpo: (limite, mensagem) => lerCorpo(req, limite, mensagem),
      });
      return r instanceof Response ? r : NextResponse.json(r);
    } catch (e) {
      return erroResposta(e);
    }
  };
}
