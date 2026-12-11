"use client";
import { useId, useState } from "react";
import { ArrowDownUp, DraftingCompass, Flame, PrinterCheck, Repeat } from "lucide-react";
import Botao from "./ui/Botao";
import { dataBR } from "@/compartilhado/dominio/datas";
import { NOME_ORDEM, ehOrdem, type Ordem } from "@/front/lib/ordenar";
import { useBusca } from "@/front/lib/useBusca";
import type { Categoria, PacoteVisao } from "@/compartilhado/dominio/tipos";

const NOME_CAT: Record<Categoria, string> = { recorrente: "Recorrentes", projeto: "Projetos" };

/** Estado dos filtros de /cards; a ordem fica lembrada no aparelho, como a busca. */
export function useFiltrosCards() {
  const [soUrgentes, setSoUrgentes] = useState(false);
  const [soNaoImpressos, setSoNaoImpressos] = useState(false);
  const [soCategoria, setSoCategoria] = useState<Categoria | null>(null);
  const [soServico, setSoServico] = useState("");
  const [de, setDe] = useState("");
  const [ate, setAte] = useState("");
  const [ordemSalva, setOrdem] = useBusca("cards-ordem");
  const ordem: Ordem = ehOrdem(ordemSalva) ? ordemSalva : "recente";
  const limpar = () => {
    setSoUrgentes(false);
    setSoNaoImpressos(false);
    setSoCategoria(null);
    setSoServico("");
    setDe("");
    setAte("");
  };
  const periodo = de || ate ? `NC ${de ? `de ${dataBR(de)}` : ""}${de && ate ? " " : ""}${ate ? `até ${dataBR(ate)}` : ""}` : "";
  const etiquetas = ([
    [soNaoImpressos && "Não impressos", () => setSoNaoImpressos(false)],
    [soUrgentes && "Urgentes", () => setSoUrgentes(false)],
    [soCategoria && NOME_CAT[soCategoria], () => setSoCategoria(null)],
    [soServico, () => setSoServico("")],
    [periodo, () => { setDe(""); setAte(""); }],
  ] as [string | false | null, () => void][]).filter((e): e is [string, () => void] => !!e[0]);
  return {
    soUrgentes, setSoUrgentes, soNaoImpressos, setSoNaoImpressos, soCategoria, setSoCategoria,
    soServico, setSoServico, de, setDe, ate, setAte, ordem, setOrdem, limpar, etiquetas, ativos: etiquetas.length,
  };
}
export type FiltrosDeCards = ReturnType<typeof useFiltrosCards>;

/** O que vai dentro do painel Filtros de /cards (specs/009 R13). */
export default function FiltrosCards({ f, base, naoImpressos, servicos, grupo }: {
  f: FiltrosDeCards;
  base: PacoteVisao[];
  naoImpressos: number;
  servicos: string[];
  grupo: (p: PacoteVisao) => string;
}) {
  const id = useId();
  return (
    <>
      <div className="filtros" role="group" aria-label="Mostrar só">
        <Botao icone={PrinterCheck} aria-pressed={f.soNaoImpressos} onClick={() => f.setSoNaoImpressos(!f.soNaoImpressos)}>
          Não impressos <span className="conta">{naoImpressos}</span>
        </Botao>
        <Botao icone={Flame} aria-pressed={f.soUrgentes} onClick={() => f.setSoUrgentes(!f.soUrgentes)}>
          Urgentes <span className="conta">{base.filter((p) => p.urgente).length}</span>
        </Botao>
        {(["recorrente", "projeto"] as const).map((c) => (
          <Botao key={c} icone={c === "recorrente" ? Repeat : DraftingCompass} aria-pressed={f.soCategoria === c} onClick={() => f.setSoCategoria(f.soCategoria === c ? null : c)}>
            {NOME_CAT[c]} <span className="conta">{base.filter((p) => p.categoria === c).length}</span>
          </Botao>
        ))}
      </div>
      <div className="campo-filtro">
        <label htmlFor={`${id}-s`}>Serviço</label>
        <select id={`${id}-s`} value={f.soServico} onChange={(e) => f.setSoServico(e.target.value)}>
          <option value="">Todos</option>
          {servicos.map((s) => <option key={s} value={s}>{s} ({base.filter((p) => grupo(p) === s).length})</option>)}
        </select>
      </div>
      <div className="campo-filtro">
        <span>Data da NC</span>
        <div className="linha-datas">
          <label>de <input type="date" value={f.de} max={f.ate || undefined} onChange={(e) => f.setDe(e.target.value)} /></label>
          <label>até <input type="date" value={f.ate} min={f.de || undefined} onChange={(e) => f.setAte(e.target.value)} /></label>
        </div>
      </div>
      <div className="campo-filtro">
        <label htmlFor={`${id}-o`}><ArrowDownUp aria-hidden size={14} /> Ordenar por</label>
        <select id={`${id}-o`} value={f.ordem} onChange={(e) => f.setOrdem(e.target.value)}>
          {Object.entries(NOME_ORDEM).map(([o, nome]) => <option key={o} value={o}>{nome}</option>)}
        </select>
      </div>
    </>
  );
}
