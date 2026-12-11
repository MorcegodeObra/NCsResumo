"use client";
import { useEffect, useState } from "react";
import type { Sugestao } from "@/compartilhado/agenda/tipos";
import { lerAgendar } from "@/front/lib/agenda";
import SoDono from "../ui/SoDono";
import Hoje from "./Hoje";
import Lancar from "./Lancar";
import Planejar from "./Planejar";
import Sugestoes from "./Sugestoes";

/** /agenda: ditar a tarefa e ver o dia no Notion. Só o dono (A11). */
export default function Agenda() {
  return (
    <SoDono>
      <AgendaDono />
    </SoDono>
  );
}

function AgendaDono() {
  const [aba, setAba] = useState<"hoje" | "planejar">("hoje");
  // Cada mudança relê as listas: o Notion é a fonte da verdade.
  const [versao, setVersao] = useState(0);
  const mudou = () => setVersao((v) => v + 1);
  // Uma sugestão (da coluna, da ficha ou da célula) preenche o lançamento; um objeto novo por toque (specs/010 R7, R9).
  const [sugestao, setSugestao] = useState<Sugestao | null>(null);
  useEffect(() => setSugestao(lerAgendar(window.location.search)), []);
  return (
    <div className="agenda-colunas">
      <div className="agenda">
        <Lancar aoMudar={mudou} sugestao={sugestao} />
        <div className="abas-agenda" role="group" aria-label="Ver">
          {(["hoje", "planejar"] as const).map((a) => (
            <button key={a} type="button" className="aba" aria-pressed={aba === a} onClick={() => setAba(a)}>
              {a === "hoje" ? "Hoje" : "Planejar"}
            </button>
          ))}
        </div>
        {aba === "hoje" ? <Hoje versao={versao} aoMudar={mudou} /> : <Planejar versao={versao} aoMudar={mudou} />}
      </div>
      <Sugestoes versao={versao} aoAgendar={(s) => setSugestao({ ...s })} />
    </div>
  );
}
