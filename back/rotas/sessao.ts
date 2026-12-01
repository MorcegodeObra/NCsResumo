import { NextRequest, NextResponse } from "next/server";
import { ErroHttp, erroResposta } from "@/back/servidor/http";
import { rota } from "@/back/servidor/rota";
import { criarCookie, NOME_COOKIE, opcoesCookie, papelDaSenha } from "@/back/servidor/sessao";

export async function POST(req: NextRequest) {
  try {
    const corpo = await req.json().catch(() => {
      throw new ErroHttp(400, "Corpo inválido.");
    });
    const papel = papelDaSenha(corpo?.senha);
    if (!papel) throw new ErroHttp(401, "Senha incorreta.");
    const r = NextResponse.json({ papel });
    r.cookies.set(NOME_COOKIE, criarCookie(papel), opcoesCookie);
    return r;
  } catch (e) {
    return erroResposta(e);
  }
}

export const GET = rota("equipe", async ({ papel }) => ({ papel }));

export async function DELETE() {
  const r = NextResponse.json({ ok: true });
  r.cookies.set(NOME_COOKIE, "", { ...opcoesCookie, maxAge: 0 });
  return r;
}
