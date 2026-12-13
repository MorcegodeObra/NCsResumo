import { NextResponse } from "next/server";
import { rota } from "@/back/servidor/rota";
import { criarCookie, NOME_COOKIE, opcoesCookie } from "@/back/servidor/sessao";

/** A própria pessoa troca a senha; o cookie é renovado e as outras sessões caem (specs/011 R10). */
export const PUT = rota("equipe", async ({ servicos, quem, corpo }) => {
  const b = await corpo(2_000);
  const sessao = await servicos.pessoas.trocarSenha(quem, b?.atual, b?.nova);
  const r = NextResponse.json({ ok: true });
  r.cookies.set(NOME_COOKIE, criarCookie(sessao), opcoesCookie);
  return r;
});
