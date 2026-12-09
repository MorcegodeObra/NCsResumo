"use client";
import { Printer, X } from "lucide-react";
import Botao from "./ui/Botao";
import type { PacoteVisao } from "@/compartilhado/dominio/tipos";

interface Props {
  pacotes: PacoteVisao[]; // os da tela, já na ordem escolhida
  naoImpressos: PacoteVisao[];
  marcados: Set<string>;
  onMarcar: (marcados: Set<string>) => void;
  onImprimir: (codigos: string[]) => void;
  onFechar: () => void;
}

/** Barra do Imprimir de /cards: os cards ganham caixa de marcar; aqui ficam os atalhos e o botão de imprimir. */
export default function EscolherImpressao({ pacotes, naoImpressos, marcados, onMarcar, onImprimir, onFechar }: Props) {
  const escolhidos = pacotes.filter((p) => marcados.has(p.codigo)).map((p) => p.codigo); // na ordem da tela
  const todos = (lista: PacoteVisao[]) => new Set(lista.map((p) => p.codigo));

  return (
    <div className="barra-acoes barra-impressao no-print" role="region" aria-label="Escolher o que imprimir" onKeyDown={(e) => e.key === "Escape" && onFechar()}>
      <p>Clique nos cards para marcar o que vai para o papel.</p>
      <Botao variante="peq" onClick={() => onMarcar(todos(pacotes))}>Todos ({pacotes.length})</Botao>
      <Botao variante="peq" onClick={() => onMarcar(todos(naoImpressos))}>Só os não impressos ({naoImpressos.length})</Botao>
      <Botao variante="peq" onClick={() => onMarcar(new Set())}>Nenhum</Botao>
      <Botao icone={X} onClick={onFechar}>Cancelar</Botao>
      <Botao variante="destaque" icone={Printer} disabled={!escolhidos.length} onClick={() => onImprimir(escolhidos)}>
        Imprimir {escolhidos.length} {escolhidos.length === 1 ? "card" : "cards"}
      </Botao>
    </div>
  );
}
