"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";
import { CalendarClock, ClipboardCheck, Ellipsis, House, KanbanSquare, KeyRound, LayoutGrid, LogOut, PanelLeftClose, PanelLeftOpen, Users, type LucideIcon } from "lucide-react";
import Entrar from "./Entrar";
import TrocarSenha from "./TrocarSenha";
import BotaoTema from "./moldura/BotaoTema";
import MenuAcoes from "./ui/MenuAcoes";
import { http, sessaoApi, type SessaoAtual } from "@/front/lib/api";
import { apagarNome, guardarNome } from "@/front/lib/nome";
import type { Papel } from "@/compartilhado/dominio/tipos";
import { NIVEL, NOME_PAPEL } from "@/compartilhado/dominio/papeis";

export const ContextoPapel = createContext<Papel>("equipe");
export const usePapel = () => useContext(ContextoPapel);

type Pagina = { href: string; nome: string; icone: LucideIcon; minimo?: Papel; celular: Papel[] };
// celular: em que barra de baixo a página aparece; as outras vão para o Mais (specs/011 R16, aprovado em 13/12/2026).
export const PAGINAS: Pagina[] = [
  { href: "/", nome: "Início", icone: House, celular: ["equipe", "coordenador", "dono"] },
  { href: "/kanban", nome: "Kanban", icone: KanbanSquare, celular: ["equipe", "coordenador", "dono"] },
  { href: "/cards", nome: "Cards", icone: LayoutGrid, celular: ["equipe", "coordenador"] },
  { href: "/agenda", nome: "Agenda", icone: CalendarClock, minimo: "dono", celular: ["dono"] },
  { href: "/ronda", nome: "Ronda", icone: ClipboardCheck, minimo: "dono", celular: ["dono"] },
  { href: "/pessoas", nome: "Pessoas", icone: Users, minimo: "coordenador", celular: [] },
];
const CHAVE_MENU = "nc-menu-recolhido";

/** Título da barra do topo: o nome da página, ou o do grupo (a ficha fica dentro de Cards). */
export function tituloDa(caminho: string | null): string {
  caminho ??= "";
  if (caminho.startsWith("/cards/")) return "Ficha do pacote";
  if (caminho === "/importar") return "Importar planilha";
  return PAGINAS.find((p) => p.href === caminho)?.nome ?? "App Obra";
}

/** Sessão, menu, barra do topo e Sair de todas as páginas; sem sessão, só o login. */
export default function Moldura({ children }: { children: React.ReactNode }) {
  // undefined = ainda verificando a sessão; null = sem sessão.
  const [sessao, setSessao] = useState<SessaoAtual | null | undefined>(undefined);
  const [trocandoSenha, setTrocandoSenha] = useState(false);
  const [maisAberto, setMaisAberto] = useState(false);
  const [erro, setErro] = useState("");
  const atual = usePathname();
  const [recolhido, setRecolhido] = useState(false);

  useEffect(() => {
    http.quandoSessaoExpirar(() => setSessao(null));
    sessaoApi.atual().then(entrou, () => setSessao(null));
    setRecolhido(localStorage.getItem(CHAVE_MENU) === "1"); // depois da hidratação, para o HTML do servidor bater
    return () => http.quandoSessaoExpirar(null);
  }, []);
  useEffect(() => setMaisAberto(false), [atual]);

  function entrou(s: SessaoAtual | null) {
    if (s) guardarNome(s.nome);
    setSessao(s);
  }

  function alternarMenu() {
    localStorage.setItem(CHAVE_MENU, recolhido ? "0" : "1");
    setRecolhido(!recolhido);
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
        <div className="cartao-login">
          <h1><img src="/icon.svg" alt="" width={28} height={28} /> App Obra</h1>
          {sessao === undefined ? <p className="cinza">Carregando…</p> : (
            <>
              <p className="cinza">Entre com o seu e-mail e a sua senha.</p>
              <Entrar onEntrou={entrou} />
            </>
          )}
        </div>
      </main>
    );
  const paginas = PAGINAS.filter((p) => NIVEL[sessao.papel] >= NIVEL[p.minimo ?? "equipe"]);
  const naBarra = (p: Pagina) => p.celular.includes(sessao.papel);
  const link = (p: Pagina, classe?: string) => (
    <Link key={p.href} href={p.href} className={classe} aria-current={atual === p.href ? "page" : undefined} title={p.nome}>
      <p.icone aria-hidden size={20} />
      <span className="rotulo">{p.nome}</span>
    </Link>
  );
  return (
    <div className={`app${recolhido ? " recolhido" : ""}`}>
      {/* No PC, menu lateral que recolhe; no celular, barra fixa embaixo com Mais (só CSS). */}
      <aside className={`menu no-print${maisAberto ? " mais-aberto" : ""}`}>
        <div className="marca">
          <button type="button" className="alternar" aria-expanded={!recolhido} aria-controls="menu-paginas" onClick={alternarMenu}
            aria-label={recolhido ? "Abrir o menu" : "Recolher o menu"} title={recolhido ? "Abrir o menu" : "Recolher o menu"}>
            {recolhido ? <PanelLeftOpen aria-hidden size={20} /> : <PanelLeftClose aria-hidden size={20} />}
          </button>
          <strong><img src="/icon.svg" alt="" width={26} height={26} /> App Obra</strong>
        </div>
        <div className="rodape-menu" id="menu-mais">
          {paginas.filter((p) => !naBarra(p)).map((p) => link(p, "so-celular-mais"))}
          <BotaoTema />
          <button type="button" className="so-celular-mais" onClick={() => setTrocandoSenha(true)}>
            <KeyRound aria-hidden size={20} /><span className="rotulo">Trocar senha</span>
          </button>
          <button type="button" className="so-celular-mais" onClick={encerrar}>
            <LogOut aria-hidden size={20} /><span className="rotulo">Sair</span>
          </button>
        </div>
        <nav id="menu-paginas" aria-label="Páginas">
          {paginas.map((p) => link(p, naBarra(p) ? undefined : "so-pc"))}
          <button type="button" className="mais" aria-expanded={maisAberto} aria-controls="menu-mais" onClick={() => setMaisAberto(!maisAberto)}>
            <Ellipsis aria-hidden size={20} />
            <span className="rotulo">Mais</span>
          </button>
        </nav>
      </aside>
      <div className="area">
        <header className="topo no-print">
          <h1>{tituloDa(atual)}</h1>
          <MenuAcoes classe="usuario" rotulo={`${sessao.nome}, ${NOME_PAPEL[sessao.papel]}: menu`}
            gatilho={<>
              <span className="avatar" aria-hidden>{sessao.nome.trim()[0]?.toUpperCase()}</span>
              <span className="quem">{sessao.nome}<small>{NOME_PAPEL[sessao.papel]}</small></span>
            </>}
            acoes={[{ rotulo: "Trocar senha", icone: KeyRound, fazer: () => setTrocandoSenha(true) }, { rotulo: "Sair", icone: LogOut, fazer: encerrar }]} />
        </header>
        <main>
          {erro && <p role="alert" className="erro">{erro}</p>}
          <ContextoPapel value={sessao.papel}>{children}</ContextoPapel>
        </main>
      </div>
      {trocandoSenha && <TrocarSenha aoFechar={() => setTrocandoSenha(false)} />}
    </div>
  );
}
