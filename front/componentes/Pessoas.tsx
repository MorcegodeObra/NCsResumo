"use client";
import { useEffect, useState } from "react";
import { KeyRound, Power, UserPlus } from "lucide-react";
import { sessaoApi, type Pessoa } from "@/front/lib/api";
import type { Papel } from "@/compartilhado/dominio/tipos";
import { alcanca, NIVEL, NOME_PAPEL, papeisAbaixo } from "@/compartilhado/dominio/papeis";
import { usePapel } from "./Moldura";
import Botao from "./ui/Botao";
import { estadoDaCarga } from "./ui/Estado";

const VAZIO = { nome: "", email: "", papel: "equipe" as Papel, senha: "" };

/** Quem entra no site: dono e coordenador cadastram, mudam o papel, desativam e redefinem a senha de quem fica abaixo (specs/011 R4, R5). */
function ListaPessoas({ meu }: { meu: Papel }) {
  const opcoes = papeisAbaixo(meu).map((p) => <option key={p} value={p}>{NOME_PAPEL[p]}</option>);
  const [pessoas, setPessoas] = useState<Pessoa[] | null>(null);
  const [nova, setNova] = useState(VAZIO);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");

  const carregar = () => sessaoApi.pessoas().then(setPessoas, (x) => setErro(x.message));
  useEffect(() => void carregar(), []);

  async function fazer(acao: () => Promise<unknown>, ok: string) {
    setErro(""), setAviso("");
    try {
      await acao();
      setAviso(ok);
      await carregar();
    } catch (x) {
      setErro(x instanceof Error ? x.message : "Não foi possível salvar.");
    }
  }

  function cadastrar(e: React.FormEvent) {
    e.preventDefault();
    fazer(async () => (await sessaoApi.cadastrar({ ...nova, email: nova.email.trim() }), setNova(VAZIO)), `${nova.nome} cadastrado(a).`);
  }

  function redefinir(p: Pessoa) {
    const senha = window.prompt(`Senha nova para ${p.nome} (mínimo 8 caracteres):`) ?? "";
    if (senha) fazer(() => sessaoApi.mudar(p.id, { senha }), `Senha de ${p.nome} redefinida. Passe a senha para a pessoa.`);
  }

  const estado = estadoDaCarga(pessoas ? "" : erro, !!pessoas, "Carregando as pessoas…");
  return (
    <>
      <form className="cadastro-pessoa" onSubmit={cadastrar} aria-label="Cadastrar pessoa">
        {(["nome", "email", "senha"] as const).map((c) => (
          <div className="campo" key={c}>
            <label htmlFor={`nova-${c}`}>{{ nome: "Nome", email: "E-mail", senha: "Senha inicial" }[c]}</label>
            <input id={`nova-${c}`} type={c === "email" ? "email" : c === "senha" ? "password" : "text"} autoComplete={c === "senha" ? "new-password" : "off"}
              minLength={c === "senha" ? 8 : undefined} maxLength={c === "nome" ? 60 : c === "email" ? 120 : 200} required
              value={nova[c]} onChange={(e) => setNova({ ...nova, [c]: e.target.value })} />
          </div>
        ))}
        <div className="campo">
          <label htmlFor="nova-papel">Papel</label>
          <select id="nova-papel" value={nova.papel} onChange={(e) => setNova({ ...nova, papel: e.target.value as Papel })}>
            {opcoes}
          </select>
        </div>
        <Botao type="submit" variante="destaque" icone={UserPlus}>Cadastrar</Botao>
      </form>
      {erro && pessoas && <p role="alert" className="erro">{erro}</p>}
      {aviso && <p role="status">{aviso}</p>}
      {estado ?? (
        <div className="rolavel">
          <table>
            <thead><tr><th>Nome</th><th>E-mail</th><th>Papel</th><th>Situação</th><th><span className="escondido">Ações</span></th></tr></thead>
            <tbody>
              {pessoas!.map((p) => (
                <tr key={p.id} className={p.ativa ? undefined : "desativada"}>
                  <td>{p.nome}</td>
                  <td>{p.email}</td>
                  {!alcanca(meu, p.papel) ? <><td>{NOME_PAPEL[p.papel]}</td><td>{p.ativa ? "Ativa" : "Desativada"}</td><td /></> : <>
                  <td>
                    <select aria-label={`Papel de ${p.nome}`} value={p.papel} onChange={(e) => fazer(() => sessaoApi.mudar(p.id, { papel: e.target.value as Papel }), `Papel de ${p.nome} mudado.`)}>
                      {opcoes}
                    </select>
                  </td>
                  <td>{p.ativa ? "Ativa" : "Desativada"}</td>
                  <td className="acoes">
                    <Botao variante="peq" icone={KeyRound} onClick={() => redefinir(p)}>Senha</Botao>
                    <Botao variante="peq" icone={Power} onClick={() => fazer(() => sessaoApi.mudar(p.id, { ativa: !p.ativa }), `${p.nome} ${p.ativa ? "desativada" : "reativada"}.`)}>
                      {p.ativa ? "Desativar" : "Reativar"}
                    </Botao>
                  </td>
                  </>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

export default function Pessoas() {
  const meu = usePapel();
  return NIVEL[meu] >= NIVEL.coordenador ? <ListaPessoas meu={meu} /> : <p>Só o dono e os coordenadores veem esta página.</p>;
}
