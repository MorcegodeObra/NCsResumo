"use client";
import { useEffect, useState } from "react";
import { FileSpreadsheet, Printer, RefreshCw } from "lucide-react";
import { diaSP } from "@/compartilhado/obra/cadeia";
import { hojeSP } from "@/front/lib/agenda";
import { baixarRonda } from "@/front/lib/ronda/exportar";
import { FILTROS, agrupar, vistas, type Filtro } from "@/front/lib/ronda/ronda";
import { useRonda } from "@/front/lib/ronda/useRonda";
import Botao from "../ui/Botao";
import { estadoDaCarga } from "../ui/Estado";
import SoDono from "../ui/SoDono";
import FolhaRonda, { NOME_FOLHA, type Folha } from "./FolhaRonda";
import GrupoCelulas from "./GrupoCelulas";
import Liberados from "./Liberados";

type Aba = "bloco" | "servico" | "liberados";
const ABAS: [Aba, string][] = [["bloco", "Por bloco"], ["servico", "Por serviço"], ["liberados", "Liberados"]];

/** /ronda: andamento dos serviços por bloco, pavimento e serviço (specs/009). Só o dono (C10). */
export default function Ronda() {
  return (
    <SoDono>
      <RondaDono />
    </SoDono>
  );
}

function RondaDono() {
  const { celulas, erro, aviso, lendo, carregar, mudar } = useRonda();
  const [aba, setAba] = useState<Aba>("bloco");
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [folha, setFolha] = useState<Folha | null>(null);
  // Só depois de a folha estar na tela é que abre a impressão (como em /cards).
  useEffect(() => {
    if (!folha) return;
    window.print();
    setFolha(null);
  }, [folha]);
  const estado = estadoDaCarga(erro, !!celulas, "Carregando a Ronda…");
  if (estado || !celulas) return estado;

  const vs = vistas(celulas, diaSP(new Date().toISOString()));
  const passa = FILTROS.find(([f]) => f === filtro)![2];
  const grupos = aba === "liberados" ? [] : agrupar(vs.filter(passa), aba);
  return (
    <div className="ronda">
      <div className="cabeca no-print">
        <h2>Ronda da obra</h2>
        <Botao variante="peq" icone={RefreshCw} onClick={carregar}>{lendo ? "Atualizando…" : "Atualizar"}</Botao>
      </div>
      <div className="acoes no-print">
        {(Object.keys(NOME_FOLHA) as Folha[]).map((f) => (
          <Botao key={f} variante="peq" icone={Printer} onClick={() => setFolha(f)} aria-label={`Imprimir: ${NOME_FOLHA[f]}`}>{NOME_FOLHA[f]}</Botao>
        ))}
        <Botao variante="peq" icone={FileSpreadsheet} onClick={() => baixarRonda(vs, hojeSP())}>Exportar Excel</Botao>
      </div>
      {aviso && <p role="alert" className="aviso no-print">{aviso}</p>}
      {folha && <FolhaRonda folha={folha} vistas={vs} />}
      <div className="abas-agenda no-print" role="group" aria-label="Ver">
        {ABAS.map(([a, nome]) => (
          <button key={a} type="button" className="aba" aria-pressed={aba === a} onClick={() => setAba(a)}>{nome}</button>
        ))}
      </div>
      <div className="no-print">
      {aba === "liberados" ? (
        <Liberados vistas={vs} aoTocar={mudar} />
      ) : (
        <>
          <div className="filtros no-print" role="group" aria-label="Filtros">
            {FILTROS.map(([f, nome, ok]) => (
              <Botao key={f} variante="peq" aria-pressed={filtro === f} onClick={() => setFiltro(f)}>
                {nome} <span className="conta">{vs.filter(ok).length}</span>
              </Botao>
            ))}
          </div>
          {grupos.length ? (
            grupos.map(([titulo, g]) => (
              <GrupoCelulas key={`${aba}-${titulo}`} titulo={titulo} vistas={g} aoTocar={mudar}
                rotulo={(v) => (aba === "bloco" ? `${v.c.pavimento} · ${v.c.servico}` : `Bloco ${v.c.bloco} · ${v.c.pavimento}`)} />
            ))
          ) : (
            <p className="vazio">Nenhuma célula com esse filtro.</p>
          )}
        </>
      )}
      </div>
    </div>
  );
}
