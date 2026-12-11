"use client";
import { useId } from "react";
import { Moon, Sun, Sunrise } from "lucide-react";
import { FECHADAS, type Tarefa } from "@/compartilhado/agenda/tipos";
import { turno, type Turno } from "@/front/lib/agenda";

const TURNOS: [Turno, string, typeof Sun, string][] = [
  ["manha", "Manhã", Sunrise, "Nada de manhã."],
  ["tarde", "Tarde", Sun, "Nada à tarde."],
  ["dia", "Dia todo", Moon, ""],
];

/** Manhã e Tarde lado a lado, sempre; Dia todo embaixo, só quando houver (specs/008 R24). */
export default function PorTurno({ tarefas, vazio, cartao }: { tarefas: Tarefa[]; vazio: string; cartao: (t: Tarefa) => React.ReactNode }) {
  const id = useId();
  if (!tarefas.length) return <p className="vazio">{vazio}</p>;
  return (
    <div className="turnos">
      {TURNOS.map(([t, nome, Icone, nada]) => {
        // pendentes em cima, fechadas embaixo (R27); o sort é estável e mantém a ordem por horário
        const ts = tarefas.filter((x) => turno(x) === t).sort((a, b) => +FECHADAS.includes(a.status) - +FECHADAS.includes(b.status));
        if (t === "dia" && !ts.length) return null;
        return (
          <section key={t} className={`turno ${t}`} aria-labelledby={`${id}-${t}`}>
            <h3 id={`${id}-${t}`}><Icone aria-hidden size={16} /> {nome} <span className="conta" aria-hidden>{ts.length}</span></h3>
            {ts.length ? <ul className="tarefas">{ts.map(cartao)}</ul> : <p className="vazio">{nada}</p>}
          </section>
        );
      })}
    </div>
  );
}
