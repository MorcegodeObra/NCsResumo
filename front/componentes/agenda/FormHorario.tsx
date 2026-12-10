"use client";
import { useId, useState } from "react";
import { NOME_BASE, type BaseAgenda } from "@/compartilhado/agenda/tipos";
import { doCampo, paraCampo } from "@/front/lib/agenda";
import Botao from "../ui/Botao";

export interface Horario {
  inicio: string;
  duracao: number;
  base?: BaseAgenda;
}

/** Dia, hora e duração (e a base, quando ainda dá para trocar). Usado no Alterar, no Mover e no Reagendar. */
export default function FormHorario({ inicial, comBase, aoSalvar, aoCancelar }: {
  inicial: { inicio: string | null; duracao: number | null; base?: BaseAgenda };
  comBase?: boolean;
  aoSalvar: (h: Horario) => void;
  aoCancelar: () => void;
}) {
  const id = useId();
  const [inicio, setInicio] = useState(inicial.inicio?.includes("T") ? paraCampo(inicial.inicio) : "");
  const [duracao, setDuracao] = useState(String(inicial.duracao ?? 60));
  const [base, setBase] = useState<BaseAgenda>(inicial.base ?? "administrativas");
  const valido = !!inicio && Number.isInteger(Number(duracao)) && Number(duracao) > 0;
  return (
    <form
      className="form-horario"
      onSubmit={(e) => {
        e.preventDefault();
        if (valido) aoSalvar({ inicio: doCampo(inicio), duracao: Number(duracao), ...(comBase ? { base } : {}) });
      }}
    >
      <label htmlFor={`${id}-i`}>Dia e hora</label>
      <input id={`${id}-i`} type="datetime-local" step={900} required value={inicio} onChange={(e) => setInicio(e.target.value)} />
      <label htmlFor={`${id}-d`}>Duração (min)</label>
      <input id={`${id}-d`} type="number" min={1} max={1440} required inputMode="numeric" value={duracao} onChange={(e) => setDuracao(e.target.value)} />
      {comBase && (
        <>
          <label htmlFor={`${id}-b`}>Base</label>
          <select id={`${id}-b`} value={base} onChange={(e) => setBase(e.target.value as BaseAgenda)}>
            {(Object.keys(NOME_BASE) as BaseAgenda[]).map((b) => (
              <option key={b} value={b}>{NOME_BASE[b]}</option>
            ))}
          </select>
        </>
      )}
      <div className="acoes">
        <Botao type="submit" variante="destaque" disabled={!valido}>Salvar</Botao>
        <Botao onClick={aoCancelar}>Voltar</Botao>
      </div>
    </form>
  );
}
