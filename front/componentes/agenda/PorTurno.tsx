"use client";
import { useId } from "react";
import { Moon, Sun, Sunrise } from "lucide-react";
import type { Tarefa } from "@/compartilhado/agenda/tipos";
import { turno, type Turno } from "@/front/lib/agenda";

const TURNOS: [Turno, string, typeof Sun][] = [["manha", "Manhã", Sunrise], ["tarde", "Tarde", Sun], ["dia", "Dia todo", Moon]];

/** As tarefas de um dia separadas em Manhã, Tarde e Dia todo, sem grupo vazio (specs/008 R24). */
export default function PorTurno({ tarefas, vazio, cartao }: { tarefas: Tarefa[]; vazio: string; cartao: (t: Tarefa) => React.ReactNode }) {
  const id = useId();
  if (!tarefas.length) return <p className="vazio">{vazio}</p>;
  return TURNOS.map(([t, nome, Icone]) => {
    const ts = tarefas.filter((x) => turno(x) === t);
    return ts.length ? (
      <section key={t} className={`turno ${t}`} aria-labelledby={`${id}-${t}`}>
        <h3 id={`${id}-${t}`}><Icone aria-hidden size={16} /> {nome} <span className="conta" aria-hidden>{ts.length}</span></h3>
        <ul className="tarefas">{ts.map(cartao)}</ul>
      </section>
    ) : null;
  });
}
