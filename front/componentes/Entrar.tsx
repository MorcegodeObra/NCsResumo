"use client";
import { useState } from "react";
import { sessaoApi, type SessaoAtual } from "@/front/lib/api";

/** Login por e-mail e senha própria (specs/011 R1). */
export default function Entrar({ onEntrou }: { onEntrou: (s: SessaoAtual) => void }) {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setEnviando(true);
    try {
      onEntrou(await sessaoApi.entrar(email.trim(), senha));
    } catch (x) {
      setErro(x instanceof Error ? x.message : "Não foi possível entrar.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form className="entrar" onSubmit={enviar}>
      <label htmlFor="email">E-mail</label>
      <input id="email" type="email" autoComplete="username" inputMode="email" maxLength={120} value={email} onChange={(e) => setEmail(e.target.value)} required />
      <label htmlFor="senha">Senha</label>
      <input id="senha" type="password" autoComplete="current-password" maxLength={200} value={senha} onChange={(e) => setSenha(e.target.value)} required />
      {erro && <p role="alert" className="erro">{erro}</p>}
      <button type="submit" disabled={enviando}>Entrar</button>
    </form>
  );
}
