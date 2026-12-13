"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";
import { CalendarClock, ClipboardCheck, KanbanSquare, KeyRound, LayoutGrid, LogOut, PanelLeftClose, PanelLeftOpen, Users, type LucideIcon } from "lucide-react";
import Entrar from "./Entrar";
import TrocarSenha from "./TrocarSenha";
import { http, sessaoApi, type SessaoAtual } from "@/front/lib/api";
import { apagarNome, guardarNome } from "@/front/lib/nome";
import type { Papel } from "@/compartilhado/dominio/tipos";

export const ContextoPapel = createContext<Papel>("equipe");
export const usePapel = () => useContext(ContextoPapel);

const NOME_PAPEL: Record<Papel, string> = { equipe: "Equipe", dono: "Dono" };
// No celular, a barra tem no máximo 5 itens contando o Sair (R19): com a Ronda (009), chegou ao limite.
const PAGINAS: [href: string, nome: string, icone: LucideIcon, soDono?: boolean][] = [
  ["/", "Kanban", KanbanSquare],
  ["/cards", "Cards", LayoutGrid],
  ["/agenda", "Agenda", CalendarClock, true],
  ["/ronda", "Ronda", ClipboardCheck, true],
  ["/pessoas", "Pessoas", Users, true],
];
const CHAVE_MENU = "nc-menu-recolhido";

/** Sessão, menu e Sair de todas as páginas; sem sessão, só o login. */
export default function Moldura({ children }: { children: React.ReactNode }) {
  // undefined = ainda verificando a sessão; null = sem sessão.
  const [sessao, setSessao] = useState<SessaoAtual | null | undefined>(undefined);
  const [trocandoSenha, setTrocandoSenha] = useState(false);
  const papel = sessao?.papel;
  const [erro, setErro] = useState("");
  const atual = usePathname();
  const [recolhido, setRecolhido] = useState(false);

  useEffect(() => {
    http.quandoSessaoExpirar(() => setSessao(null));
    sessaoApi.atual().then(entrou, () => setSessao(null));
    setRecolhido(localStorage.getItem(CHAVE_MENU) === "1"); // depois da hidratação, para o HTML do servidor bater
    return () => http.quandoSessaoExpirar(null);
  }, []);

  function alternarMenu() {
    localStorage.setItem(CHAVE_MENU, recolhido ? "0" : "1");
    setRecolhido(!recolhido);
  }

  function entrou(s: SessaoAtual | null) {
    if (s) guardarNome(s.nome);
    setSessao(s);
  }

  async function encerrar() {
    setErro("");
    try {
      await sessaoApi.sair();
      apagarNome();
      setSessao(null);
    } catch {
      setErro("Não foi possível sair. Tente de novo.");
    }
  }

  if (!sessao)
    return (
      <main className="centro">
        <h1><img src="/icon.svg" alt="" width={28} height={28} /> App Obra</h1>
        {sessao === undefined ? <p className="cinza">Carregando…</p> : <Entrar onEntrou={entrou} />}
      </main>
    );
  const paginas = PAGINAS.filter(([, , , soDono]) => !soDono || papel === "dono");
  return (
    <div className={`app${recolhido ? " recolhido" : ""}`}>
      {/* No PC, menu lateral que recolhe; no celular, barra fixa embaixo (só CSS). */}
      <aside className="menu no-print">
        <div className="marca">
          <button type="button" className="alternar" aria-expanded={!recolhido} aria-controls="menu-paginas" onClick={alternarMenu}
            aria-label={recolhido ? "Abrir o menu" : "Recolher o menu"} title={recolhido ? "Abrir o menu" : "Recolher o menu"}>
            {recolhido ? <PanelLeftOpen aria-hidden size={20} /> : <PanelLeftClose aria-hidden size={20} />}
          </button>
          <h1><img src="/icon.svg" alt="" width={28} height={28} /> App Obra</h1>
        </div>
        <nav id="menu-paginas" aria-label="Páginas">
          {paginas.map(([href, nome, Icone]) => (
            <Link key={href} href={href} aria-current={atual === href ? "page" : undefined} title={nome}>
              <Icone aria-hidden size={20} />
              <span className="rotulo">{nome}</span>
            </Link>
          ))}
          <button type="button" className="sair" onClick={encerrar} title="Sair">
            <LogOut aria-hidden size={20} />
            <span className="rotulo">Sair</span>
          </button>
        </nav>
        <button type="button" className="quem" onClick={() => setTrocandoSenha(true)} title="Trocar senha">
          <KeyRound aria-hidden size={14} /> {sessao.nome} · {NOME_PAPEL[sessao.papel]}
        </button>
        {trocandoSenha && <TrocarSenha aoFechar={() => setTrocandoSenha(false)} />}
      </aside>
      <main>
        {erro && <p role="alert" className="erro">{erro}</p>}
        <ContextoPapel value={sessao.papel}>{children}</ContextoPapel>
      </main>
    </div>
  );
}
