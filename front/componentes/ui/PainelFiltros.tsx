"use client";
import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import Botao from "./Botao";
import Janela from "./Janela";

/** Botão "Filtros" com quantos estão ativos; abre o painel (no celular, sobe de baixo). Padrão das páginas (specs/009 R13). */
export default function PainelFiltros({ ativos, ver, aoLimpar, children }: { ativos: number; ver: string; aoLimpar: () => void; children: React.ReactNode }) {
  const [aberto, setAberto] = useState(false);
  const fechar = () => setAberto(false);
  return (
    <>
      <Botao icone={SlidersHorizontal} aria-expanded={aberto} onClick={() => setAberto(true)}
        aria-label={ativos ? `Filtros (${ativos} ${ativos === 1 ? "ativo" : "ativos"})` : "Filtros"}>
        Filtros {ativos > 0 && <span className="conta-ativos" aria-hidden>{ativos}</span>}
      </Botao>
      {aberto && (
        <Janela titulo="Filtros" classe="painel" aoFechar={fechar}>
          <div className="campos-filtro">{children}</div>
          <div className="acoes rodape-painel">
            {ativos > 0 && <Botao onClick={aoLimpar}>Limpar</Botao>}
            <Botao variante="destaque" onClick={fechar}>{ver}</Botao>
          </div>
        </Janela>
      )}
    </>
  );
}
