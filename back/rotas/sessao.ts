import { NextRequest, NextResponse } from "next/server";
import { ErroHttp, erroResposta } from "@/back/servidor/http";
import { rota } from "@/back/servidor/rota";
import { servicos } from "@/back/servidor/servicos";
import { criarCookie, NOME_COOKIE, opcoesCookie } from "@/back/servidor/sessao";

/** Login por e-mail e senha própria (specs/011 R1, R7, R8). */
export async function POST(req: NextRequest) {
  try {
    const corpo = await req.json().catch(() => {
      throw new ErroHttp(400, "Corpo inválido.");
    });
    const { quem, sessao } = await servicos().pessoas.entrar(corpo?.email, corpo?.senha);
    const r = NextResponse.json({ nome: quem.nome, papel: quem.papel });
    r.cookies.set(NOME_COOKIE, criarCookie(sessao), opcoesCookie);
    return r;
  } catch (e) {
    return erroResposta(e);
  }
}

export const GET = rota("equipe", async ({ quem }) => ({ nome: quem.nome, papel: quem.papel }));

export async function DELETE() {
  const r = NextResponse.json({ ok: true });
  r.cookies.set(NOME_COOKIE, "", { ...opcoesCookie, maxAge: 0 });
  return r;
}
