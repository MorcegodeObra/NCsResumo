"use client";
import { useState } from "react";
import type { RespostaInicio } from "@/compartilhado/dominio/inicio";
import { dataBR } from "@/compartilhado/dominio/datas";
import { marcas, topoRedondo } from "@/front/lib/escala";

const L = 640, A = 240, M = { e: 36, d: 12, c: 14, b: 28 };
const SERIES = [
  { campo: "abertas", nome: "Abertos", cor: "var(--serie-1)" },
  { campo: "concluidas", nome: "Concluídos", cor: "var(--serie-2)" },
] as const;
const curto = (dia: string) => dataBR(dia).slice(0, 5);

/** Pacotes abertos e concluídos por semana (uma tarefa com muitas NCs conta 1), 12 semanas (specs/011 R21, R25). Linha fina, cursor com os números, tabela para o leitor de tela. */
export default function GraficoSemanas({ semanas }: { semanas: RespostaInicio["semanas"] }) {
  const [ativa, setAtiva] = useState<number | null>(null);
  const topo = topoRedondo(Math.max(0, ...semanas.flatMap((s) => [s.abertas, s.concluidas])));
  const passo = (L - M.e - M.d) / Math.max(1, semanas.length - 1);
  const x = (i: number) => M.e + i * passo;
  const y = (v: number) => A - M.b - (v / topo) * (A - M.b - M.c);
  const vazio = semanas.every((s) => s.abertas + s.concluidas === 0);
  const s = ativa === null ? null : semanas[ativa];

  return (
    <section className="painel grafico" aria-labelledby="titulo-semanas">
      <div className="cabeca-painel">
        <h2 id="titulo-semanas">Pacotes no tempo</h2>
        <ul className="legenda">
          {SERIES.map((sr) => <li key={sr.campo}><span className="amostra" style={{ background: sr.cor }} aria-hidden />{sr.nome}</li>)}
        </ul>
      </div>
      {vazio ? <p className="cinza">Sem dados no período.</p> : (
        <>
          <p className="leitura" aria-live="polite">
            {s ? <>Semana de {dataBR(s.inicio)}: <strong>{s.abertas}</strong> abertos · <strong>{s.concluidas}</strong> concluídos</> : "Passe o mouse ou use Tab nas semanas para ver os números."}
          </p>
          <svg viewBox={`0 0 ${L} ${A}`} role="img" aria-label="Gráfico de pacotes abertos e concluídos por semana; os números estão na tabela a seguir" onMouseLeave={() => setAtiva(null)}>
            {marcas(topo).map((v) => (
              <g key={v} className="grade-y">
                <line x1={M.e} x2={L - M.d} y1={y(v)} y2={y(v)} />
                <text x={M.e - 6} y={y(v) + 4} textAnchor="end">{v}</text>
              </g>
            ))}
            {semanas.map((sm, i) => (i % 2 === semanas.length % 2 ? null : <text key={sm.inicio} className="eixo-x" x={x(i)} y={A - 8} textAnchor="middle">{curto(sm.inicio)}</text>))}
            {s && <line className="cursor" x1={x(ativa!)} x2={x(ativa!)} y1={M.c} y2={A - M.b} />}
            {SERIES.map((sr) => (
              <g key={sr.campo}>
                <polyline fill="none" stroke={sr.cor} strokeWidth={2} strokeLinejoin="round" points={semanas.map((sm, i) => `${x(i)},${y(sm[sr.campo])}`).join(" ")} />
                {semanas.map((sm, i) => <circle key={i} cx={x(i)} cy={y(sm[sr.campo])} r={ativa === i ? 5 : 3.5} fill={sr.cor} className="ponto" />)}
              </g>
            ))}
            {semanas.map((sm, i) => (
              <rect key={sm.inicio} className="alvo" x={x(i) - passo / 2} y={M.c} width={passo} height={A - M.b - M.c} tabIndex={0}
                aria-label={`Semana de ${dataBR(sm.inicio)}: ${sm.abertas} abertos, ${sm.concluidas} concluídos`}
                onMouseEnter={() => setAtiva(i)} onFocus={() => setAtiva(i)} onBlur={() => setAtiva(null)} />
            ))}
          </svg>
        </>
      )}
      <table className="escondido">
        <caption>Pacotes por semana</caption>
        <thead><tr><th>Semana</th><th>Abertos</th><th>Concluídos</th></tr></thead>
        <tbody>{semanas.map((sm) => <tr key={sm.inicio}><td>{dataBR(sm.inicio)}</td><td>{sm.abertas}</td><td>{sm.concluidas}</td></tr>)}</tbody>
      </table>
    </section>
  );
}
