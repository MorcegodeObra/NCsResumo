import Link from "next/link";
import { CalendarPlus } from "lucide-react";
import { sugestaoFvs } from "@/compartilhado/agenda/sugestao";
import { linkAgendar } from "@/front/lib/agenda";
import type { CampoRonda, CelulaRonda } from "@/compartilhado/obra/tipos";
import { NOME_CAMPO, nomeEstado, proximo, type Vista } from "@/front/lib/ronda/ronda";

const CAMPOS: CampoRonda[] = ["obra", "fvs", "fiscalizacao"];

/** Uma célula: situação e os três botões; cada toque passa ao próximo estado (R3). */
export default function Celula({ v: { c, s, pacotes }, rotulo, aoTocar }: { v: Vista; rotulo: string; aoTocar: (c: CelulaRonda, campo: CampoRonda) => void }) {
  return (
    <li className={`celula-ronda sit-${s.k || "fora"}`} aria-label={rotulo}>
      <div className="nome">
        <span>{rotulo}</span>
        {s.t && <span className="situacao-ronda">{s.t}</span>}
        {/* NCs da planilha (specs/010 R4): só mostra, não muda a situação */}
        {pacotes.map((p) => (
          <Link key={p.codigo} href={`/cards/${p.codigo}`} className="selo-nc" aria-label={`${p.ncs} ${p.ncs === 1 ? "NC" : "NCs"} do pacote ${p.codigo}`}>
            {p.ncs} {p.ncs === 1 ? "NC" : "NCs"}
          </Link>
        ))}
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
        {/* specs/010 R9: a FVS desta célula vai para a agenda já preenchida (a Ronda é só do dono) */}
        <Link href={linkAgendar(sugestaoFvs(c))} className="botao icone" aria-label={`Agendar FVS de ${c.servico}, Bloco ${c.bloco}, ${c.pavimento}`} title="Agendar FVS">
          <CalendarPlus aria-hidden size={16} />
        </Link>
      </div>
    </li>
  );
}
