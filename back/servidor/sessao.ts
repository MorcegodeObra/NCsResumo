import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { Papel } from "@/compartilhado/dominio/tipos";
import { NIVEL } from "@/compartilhado/dominio/papeis";
import { ErroHttp } from "./http";

// Sessão em cookie assinado: "id.versao.expiracao.assinatura" (specs/011 research.md "Sessão e R9").
export const NOME_COOKIE = "sessao";
export const DURACAO_SESSAO_S = 12 * 3600;
export const opcoesCookie = { httpOnly: true, secure: true, sameSite: "lax" as const, path: "/", maxAge: DURACAO_SESSAO_S };

/** Quem está logado, lido do banco a cada pedido. */
export interface Quem {
  id: number;
  nome: string;
  papel: Papel;
}
export interface Sessao {
  id: number;
  versao: number;
}

/** Falha fechada: sem segredo forte, ninguém entra. */
function segredo(): string {
  const s = process.env.SEGREDO_SESSAO ?? "";
  if (s.length < 32) throw new ErroHttp(500, "Acesso não configurado no servidor.");
  return s;
}

const assinar = (dados: string, chave: string) => createHmac("sha256", chave).update(dados).digest("base64url");

export function criarCookie({ id, versao }: Sessao, agora = Date.now()): string {
  const dados = `${id}.${versao}.${Math.floor(agora / 1000) + DURACAO_SESSAO_S}`;
  return `${dados}.${assinar(dados, segredo())}`;
}

export function lerSessao(valor: string | undefined, agora = Date.now()): Sessao | null {
  const partes = (valor ?? "").split(".");
  if (partes.length !== 4 || !partes.slice(0, 3).every((p) => /^\d{1,12}$/.test(p))) return null;
  const [id, versao, exp, assinatura] = partes;
  let chave: string;
  try {
    chave = segredo();
  } catch {
    return null;
  }
  const esperada = assinar(`${id}.${versao}.${exp}`, chave);
  if (assinatura.length !== esperada.length || !timingSafeEqual(Buffer.from(assinatura), Buffer.from(esperada))) return null;
  if (!(Number(exp) * 1000 > agora)) return null;
  return { id: Number(id), versao: Number(versao) };
}

/** 401 sem pessoa; 403 se o papel da pessoa fica abaixo do mínimo da rota. O dono passa em tudo. */
export function exigirPapel(quem: Quem | null, papel: Papel): Quem {
  if (!quem) throw new ErroHttp(401, "Entre para continuar.");
  if (NIVEL[quem.papel] < NIVEL[papel]) throw new ErroHttp(403, papel === "dono" ? "Só o dono pode fazer isso." : "Você não tem acesso a isso.");
  return quem;
}
