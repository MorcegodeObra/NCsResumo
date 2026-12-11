"use client";
import { useId, useState } from "react";
import { ExternalLink } from "lucide-react";
import { FECHADAS, NOME_BASE, RESULTADOS, type RespostaLancar, type Resultado, type Tarefa } from "@/compartilhado/agenda/tipos";
import { agendaApi } from "@/front/lib/api";
import { agoraArredondado, quando } from "@/front/lib/agenda";
import { useAcao } from "@/front/lib/useAcao";
import Botao from "../ui/Botao";
import Trava from "../Trava";
import FormHorario, { type Horario } from "./FormHorario";

export type AcaoTarefa = "concluir" | "confirmar" | "mover" | "reagendar" | "cancelar";
const ROTULO: Record<AcaoTarefa, string> = { concluir: "Concluir", confirmar: "Confirmar", mover: "Mover", reagendar: "Reagendar", cancelar: "Cancelar" };

/** Uma tarefa da agenda com as ações que a aba permite (R13 a R16). */
export default function CartaoTarefa({ tarefa: t, acoes, aoMudar }: { tarefa: Tarefa; acoes: AcaoTarefa[]; aoMudar: (t: Tarefa) => void }) {
  const [aberta, setAberta] = useState<AcaoTarefa | null>(null);
  const [pendente, setPendente] = useState<{ h: Horario; r: RespostaLancar } | null>(null);
  const acao = useAcao();
  const visiveis = acoes.filter((a) => a !== "confirmar" || t.status === "A fazer");

  const mudar = (p: Parameters<typeof agendaApi.mudar>[1]) =>
    acao.fazer(async () => {
      const r = await agendaApi.mudar(t.pagina, p);
      if ("tarefa" in r) {
        setAberta(null);
        setPendente(null);
        aoMudar(r.tarefa);
      } else if (p.acao === "mover") setPendente({ h: p, r });
    });

  const mover = (h: Horario, confirmarConflito = false) => mudar({ acao: "mover", inicio: h.inicio, duracao: h.duracao, ...(confirmarConflito ? { confirmarConflito } : {}) });

  return (
    <li className={`tarefa ${t.base}${t.status === "A fazer" ? " a-fazer" : ""}${t.status === "Cancelada" ? "" : FECHADAS.includes(t.status) ? " feita" : " pendente"}`} aria-busy={acao.ocupado}>
      <Trava ativa={acao.ocupado} texto="Falando com o Notion…" />
      <h3>{t.titulo}</h3>
      <p className="cinza">
        {quando(t)} · {NOME_BASE[t.base]} · <span className="status">{t.status}</span>
        {" "}
        <a href={t.url} target="_blank" rel="noopener noreferrer" aria-label={`Abrir ${t.titulo} no Notion`}>
          <ExternalLink aria-hidden size={14} />
        </a>
      </p>
      {!aberta && (
        <div className="acoes">
          {visiveis.map((a) => (
            <Botao key={a} variante="peq" aria-label={`${ROTULO[a]} ${t.titulo}`}
              onClick={() => (a === "confirmar" || a === "cancelar" ? mudar({ acao: a }) : setAberta(a))}>
              {ROTULO[a]}
            </Botao>
          ))}
        </div>
      )}
      {acao.erro && <p role="alert" className="erro">{acao.erro}</p>}
      {(aberta === "mover" || aberta === "reagendar") && !pendente && (
        <FormHorario inicial={t} aoSalvar={(h) => mover(h)} aoCancelar={() => setAberta(null)} />
      )}
      {pendente && (
        <div role="alert" className="aviso-agenda">
          {pendente.r.situacao === "conflito" ? `Esse horário tem conflito com ${pendente.r.com.map((c) => c.titulo).join(", ")}.` : "Esse horário fica fora da jornada."}
          {pendente.r.situacao === "dividir" ? " Divida a tarefa em partes de até 9 h." : (
            <Botao variante="peq" onClick={() => mover(pendente.h, true)}>Mover mesmo assim</Botao>
          )}
          <Botao variante="peq" onClick={() => setPendente(null)}>Escolher outro horário</Botao>
        </div>
      )}
      {aberta === "concluir" && <Concluir tarefa={t} aoSalvar={(tempoReal, terminou, resultado) => mudar({ acao: "concluir", tempoReal, terminou, ...(resultado ? { resultado } : {}) })} aoCancelar={() => setAberta(null)} />}
    </li>
  );
}

/** Ao concluir, sugere a duração planejada como tempo real e agora como fim (R25); em fiscalização, pede o resultado (R16). */
function Concluir({ tarefa: t, aoSalvar, aoCancelar }: { tarefa: Tarefa; aoSalvar: (tempoReal: number, terminou: string, r?: Resultado) => void; aoCancelar: () => void }) {
  const id = useId();
  const [tempo, setTempo] = useState(String(t.duracao ?? 60));
  const [terminou, setTerminou] = useState(agoraArredondado);
  const [resultado, setResultado] = useState<Resultado | "">("");
  const fisc = t.base === "fiscalizacoes";
  const valido = Number.isInteger(Number(tempo)) && Number(tempo) >= 0 && !!terminou && (!fisc || !!resultado);
  return (
    <form className="form-horario" onSubmit={(e) => { e.preventDefault(); if (valido) aoSalvar(Number(tempo), terminou, resultado || undefined); }}>
      <label htmlFor={`${id}-t`}>Tempo real (min)</label>
      <input id={`${id}-t`} type="number" min={0} max={1440} inputMode="numeric" required value={tempo} onChange={(e) => setTempo(e.target.value)} />
      <label htmlFor={`${id}-f`}>Terminou às</label>
      <input id={`${id}-f`} type="time" required value={terminou} onChange={(e) => setTerminou(e.target.value)} />
      {fisc && (
        <>
          <label htmlFor={`${id}-r`}>Resultado</label>
          <select id={`${id}-r`} required value={resultado} onChange={(e) => setResultado(e.target.value as Resultado)}>
            <option value="">Escolha…</option>
            {RESULTADOS.map((r) => <option key={r}>{r}</option>)}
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
