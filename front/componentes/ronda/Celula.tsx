import type { CampoRonda, CelulaRonda } from "@/compartilhado/obra/tipos";
import { NOME_CAMPO, nomeEstado, proximo, type Vista } from "@/front/lib/ronda/ronda";

const CAMPOS: CampoRonda[] = ["obra", "fvs", "fiscalizacao"];

/** Uma célula: situação e os três botões; cada toque passa ao próximo estado (R3). */
export default function Celula({ v: { c, s }, rotulo, aoTocar }: { v: Vista; rotulo: string; aoTocar: (c: CelulaRonda, campo: CampoRonda) => void }) {
  return (
    <li className={`celula-ronda sit-${s.k || "fora"}`} aria-label={rotulo}>
      <div className="nome">
        <span>{rotulo}</span>
        {s.t && <span className="situacao-ronda">{s.t}</span>}
      </div>
      <div className="estados">
        {CAMPOS.map((campo) => (
          <button key={campo} type="button" className={`estado ${campo} e${c[campo]}`} onClick={() => aoTocar(c, campo)}
            aria-label={`${NOME_CAMPO[campo]} de ${c.servico}, Bloco ${c.bloco}, ${c.pavimento}: ${nomeEstado(campo, c[campo])}. Tocar muda para ${nomeEstado(campo, proximo(c[campo]))}`}>
            <small>{NOME_CAMPO[campo]}</small>
            {nomeEstado(campo, c[campo])}
          </button>
        ))}
        {c.naoConformes > 0 && <span className="conta" title="Vezes em não conforme">NC ×{c.naoConformes}</span>}
      </div>
    </li>
  );
}
