"use client";
import { useEffect, useId, useRef, useState } from "react";
import { Ellipsis, type LucideIcon } from "lucide-react";
import Botao from "./Botao";

export interface Acao {
  rotulo: string;
  icone?: LucideIcon;
  fazer?: () => void;
  href?: string;
}

/**
 * Botão "Ações ⋯" com a lista das ações da página; escolher, Esc ou tocar fora fecham (specs/009 R14).
 * Com `gatilho`, o botão mostra outro conteúdo (o menu do usuário, specs/011 R15).
 */
export default function MenuAcoes({ acoes, gatilho, classe, rotulo }: { acoes: (Acao | false | null | undefined)[]; gatilho?: React.ReactNode; classe?: string; rotulo?: string }) {
  const [aberto, setAberto] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: Event) => !ref.current?.contains(e.target as Node) && setAberto(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    document.addEventListener("pointerdown", fora);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", fora);
      document.removeEventListener("keydown", esc);
    };
  }, [aberto]);
  const lista = acoes.filter((a): a is Acao => !!a);
  return (
    <div className={["menu-acoes no-print", classe].filter(Boolean).join(" ")} ref={ref}>
      <Botao icone={gatilho ? undefined : Ellipsis} aria-label={rotulo} aria-expanded={aberto} aria-controls={id} onClick={() => setAberto(!aberto)}>{gatilho ?? "Ações"}</Botao>
      {aberto && (
        <ul id={id} className="lista-acoes">
          {lista.map(({ rotulo, icone, fazer, href }) => (
            <li key={rotulo}>
              {href ? <Botao href={href} icone={icone}>{rotulo}</Botao> : (
                <Botao icone={icone} onClick={() => { setAberto(false); fazer?.(); }}>{rotulo}</Botao>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
