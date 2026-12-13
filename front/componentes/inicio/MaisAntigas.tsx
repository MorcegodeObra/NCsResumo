import Link from "next/link";
import type { RespostaInicio } from "@/compartilhado/dominio/inicio";

/** Os 5 cards abertos há mais tempo, com barra de idade (specs/011 R23). */
export default function MaisAntigas({ antigas }: { antigas: RespostaInicio["antigas"] }) {
  const max = Math.max(1, ...antigas.map((a) => a.dias));
  return (
    <section className="painel" aria-labelledby="titulo-antigas">
      <div className="cabeca-painel"><h2 id="titulo-antigas">Abertos há mais tempo</h2><Link href="/cards">Ver os cards</Link></div>
      {antigas.length === 0 ? <p className="cinza">Nenhum card aberto.</p> : (
        <table className="antigas">
          <thead><tr><th>Card</th><th>Local</th><th>Dias abertos</th></tr></thead>
          <tbody>
            {antigas.map((a) => (
              <tr key={a.codigo}>
                <td><Link href={`/cards/${a.codigo}`}>{a.codigo}</Link></td>
                <td>{a.local}</td>
                <td className="idade">
                  <span className="trilho" aria-hidden><span className="cheio" style={{ width: `${(a.dias / max) * 100}%` }} /></span>
                  <strong>{a.dias}</strong>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
