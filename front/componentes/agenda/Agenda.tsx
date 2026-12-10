"use client";
import { useState } from "react";
import SoDono from "../ui/SoDono";
import Hoje from "./Hoje";
import Lancar from "./Lancar";
import Planejar from "./Planejar";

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
  return (
    <div className="agenda">
      <Lancar aoMudar={mudou} />
      <div className="abas-agenda" role="group" aria-label="Ver">
        {(["hoje", "planejar"] as const).map((a) => (
          <button key={a} type="button" className="aba" aria-pressed={aba === a} onClick={() => setAba(a)}>
            {a === "hoje" ? "Hoje" : "Planejar"}
          </button>
        ))}
      </div>
      {aba === "hoje" ? <Hoje versao={versao} aoMudar={mudou} /> : <Planejar versao={versao} aoMudar={mudou} />}
    </div>
  );
}
