import type { CampoRonda, CelulaRonda } from "@/compartilhado/obra/tipos";
import { agrupar, type Vista } from "@/front/lib/ronda/ronda";
import GrupoCelulas from "./GrupoCelulas";

/** O que já pode começar (R4): células liberadas pela cadeia, por serviço, todas abertas. */
export default function Liberados({ vistas, aoTocar }: { vistas: Vista[]; aoTocar: (c: CelulaRonda, campo: CampoRonda) => void }) {
  const grupos = agrupar(vistas.filter((v) => v.s.k === "lib"), "servico");
  if (!grupos.length) return <p className="vazio">Nada liberado agora.</p>;
  return grupos.map(([servico, g]) => (
    <GrupoCelulas key={servico} titulo={servico} vistas={g} aberto aoTocar={aoTocar} rotulo={(v) => `Bloco ${v.c.bloco} · ${v.c.pavimento}`} />
  ));
}
