"use client";
import { useState } from "react";
import { Save } from "lucide-react";
import { sessaoApi } from "@/front/lib/api";
import Botao from "./ui/Botao";
import Janela from "./ui/Janela";

/** A própria pessoa troca a senha (specs/011 R10). As outras sessões dela caem. */
export default function TrocarSenha({ aoFechar }: { aoFechar: () => void }) {
  const [atual, setAtual] = useState("");
  const [nova, setNova] = useState("");
  const [repetida, setRepetida] = useState("");
  const [msg, setMsg] = useState<{ erro?: string; ok?: string }>({});
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (nova !== repetida) return setMsg({ erro: "A senha nova e a repetição não são iguais." });
    if (nova.length < 8) return setMsg({ erro: "A senha nova precisa ter pelo menos 8 caracteres." });
    setEnviando(true);
    try {
      await sessaoApi.trocarSenha(atual, nova);
      setMsg({ ok: "Senha trocada. Nos outros aparelhos, entre de novo." });
      setAtual(""), setNova(""), setRepetida("");
    } catch (x) {
      setMsg({ erro: x instanceof Error ? x.message : "Não foi possível trocar a senha." });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Janela titulo="Trocar senha" aoFechar={aoFechar}>
      <form className="entrar" onSubmit={enviar}>
        <label htmlFor="senha-atual">Senha atual</label>
        <input id="senha-atual" type="password" autoComplete="current-password" value={atual} onChange={(e) => setAtual(e.target.value)} required />
        <label htmlFor="senha-nova">Senha nova (mínimo 8)</label>
        <input id="senha-nova" type="password" autoComplete="new-password" minLength={8} maxLength={200} value={nova} onChange={(e) => setNova(e.target.value)} required />
        <label htmlFor="senha-repetida">Repita a senha nova</label>
        <input id="senha-repetida" type="password" autoComplete="new-password" value={repetida} onChange={(e) => setRepetida(e.target.value)} required />
        {msg.erro && <p role="alert" className="erro">{msg.erro}</p>}
        {msg.ok && <p role="status">{msg.ok}</p>}
        <Botao type="submit" variante="destaque" icone={Save} disabled={enviando}>Trocar</Botao>
      </form>
    </Janela>
  );
}
