import "server-only";
import { NextRequest, NextResponse } from "next/server";
import type { Papel } from "@/compartilhado/dominio/tipos";
import { erroResposta, lerCorpo } from "./http";
import { servicos, type Servicos } from "./servicos";
import { exigirPapel } from "./sessao";
import { codigoDaRota, idNcDaRota } from "./validar";

type Contexto = { params: Promise<any> };

/** O que a rota recebe pronto; código, NC e corpo são lidos quando ela pede, na ordem em que pede. */
export interface Pedido {
  req: NextRequest;
  papel: Papel;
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
      const papel = exigirPapel(req, papelMinimo);
      let s: Servicos | undefined;
      const r = await fazer({
        req,
        papel,
        // Só na primeira vez que a rota usa: a sessão não precisa de banco.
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
