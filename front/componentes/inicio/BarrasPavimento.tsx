import Link from "next/link";
import type { RespostaInicio } from "@/compartilhado/dominio/inicio";

/** Andamento da Ronda por pavimento: serviços concluídos sobre o total (specs/011 R22). Só o dono. */
export default function BarrasPavimento({ pavimentos }: { pavimentos: NonNullable<RespostaInicio["pavimentos"]> }) {
  return (
    <section className="painel" aria-labelledby="titulo-pavimentos">
      <div className="cabeca-painel"><h2 id="titulo-pavimentos">Ronda por pavimento</h2><Link href="/ronda">Abrir a Ronda</Link></div>
      <ul className="barras">
        {pavimentos.map((p) => {
          const pct = p.total ? Math.round((p.concluidas / p.total) * 100) : 0;
          return (
            <li key={p.pavimento}>
              <span className="nome-barra">{p.pavimento}</span>
              <span className="trilho" aria-hidden><span className="cheio" style={{ width: `${pct}%` }} /></span>
              <span className="valor-barra">{pct}%<small> · {p.concluidas} de {p.total}</small></span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
