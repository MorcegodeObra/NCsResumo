"use client";
import { useState } from "react";
import { Printer, X } from "lucide-react";
import Botao from "./ui/Botao";
import { dataBR } from "@/compartilhado/dominio/datas";
import type { PacoteVisao } from "@/compartilhado/dominio/tipos";

interface Props {
  pacotes: PacoteVisao[]; // os da tela, já na ordem escolhida
  impressoEm: (p: PacoteVisao) => string | undefined;
  onImprimir: (codigos: string[]) => void;
  onFechar: () => void;
}

/** Janela do Imprimir de /cards: escolher card a card o que vai para o papel. Começa com os não impressos. */
export default function EscolherImpressao({ pacotes, impressoEm, onImprimir, onFechar }: Props) {
  const naoImpressos = pacotes.filter((p) => !impressoEm(p));
  const [marcados, setMarcados] = useState(() => new Set((naoImpressos.length ? naoImpressos : pacotes).map((p) => p.codigo)));
  const escolhidos = pacotes.filter((p) => marcados.has(p.codigo)).map((p) => p.codigo); // na ordem da tela

  function alternar(codigo: string) {
    const s = new Set(marcados);
    if (!s.delete(codigo)) s.add(codigo);
    setMarcados(s);
  }

  return (
    <div className="fundo-janela no-print" onClick={(e) => e.target === e.currentTarget && onFechar()}>
      <div className="janela" role="dialog" aria-modal="true" aria-labelledby="titulo-impressao" onKeyDown={(e) => e.key === "Escape" && onFechar()}>
        <header>
          <h2 id="titulo-impressao">O que imprimir?</h2>
          <button type="button" className="botao icone" aria-label="Fechar" onClick={onFechar} autoFocus>
            <X aria-hidden size={16} />
          </button>
        </header>
        <div className="botoes">
          <Botao variante="peq" onClick={() => setMarcados(new Set(pacotes.map((p) => p.codigo)))}>Todos ({pacotes.length})</Botao>
          <Botao variante="peq" onClick={() => setMarcados(new Set(naoImpressos.map((p) => p.codigo)))}>Só os não impressos ({naoImpressos.length})</Botao>
          <Botao variante="peq" onClick={() => setMarcados(new Set())}>Nenhum</Botao>
        </div>
        <ul className="lista-impressao">
          {pacotes.map((p) => {
            const em = impressoEm(p);
            return (
              <li key={p.codigo}>
                <label>
                  <input type="checkbox" checked={marcados.has(p.codigo)} onChange={() => alternar(p.codigo)} />
                  <span>
                    <strong>{p.bloco} · {p.pavimento}</strong> — {p.tarefa}
                    <small>
                      {p.codigo}
                      {p.recenteEm && ` · NC de ${dataBR(p.recenteEm).slice(0, 5)}`}
                      {p.urgente && " · urgente"}
                      {em ? ` · impresso ${dataBR(em).slice(0, 5)}` : " · não impresso"}
                    </small>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
        <footer className="botoes">
          <Botao onClick={onFechar}>Cancelar</Botao>
          <Botao variante="destaque" icone={Printer} disabled={!escolhidos.length} onClick={() => onImprimir(escolhidos)}>
            Imprimir {escolhidos.length} {escolhidos.length === 1 ? "card" : "cards"}
          </Botao>
        </footer>
      </div>
    </div>
  );
}
