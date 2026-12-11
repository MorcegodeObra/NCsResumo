"use client";
import { useId, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { chave } from "@/compartilhado/obra/catalogo";
import type { CampoRonda, CelulaRonda } from "@/compartilhado/obra/tipos";
import type { Vista } from "@/front/lib/ronda/ronda";
import Celula from "./Celula";

/** Um bloco ou um serviço. Fechado, não monta as células: são 1.272 linhas com 3 botões (plan.md). */
export default function GrupoCelulas({ titulo, vistas, rotulo, aberto = false, aoTocar }: {
  titulo: string;
  vistas: Vista[];
  rotulo: (v: Vista) => string;
  aberto?: boolean;
  aoTocar: (c: CelulaRonda, campo: CampoRonda) => void;
}) {
  const [abrir, setAbrir] = useState(aberto);
  const id = useId();
  const Seta = abrir ? ChevronDown : ChevronRight;
  return (
    <section className="grupo-ronda">
      <h3>
        <button type="button" aria-expanded={abrir} aria-controls={id} onClick={() => setAbrir(!abrir)}>
          <Seta aria-hidden size={16} /> {titulo} <span className="conta">{vistas.length}</span>
        </button>
      </h3>
      {abrir && (
        <ul id={id} className="celulas-ronda">
          {vistas.map((v) => <Celula key={chave(v.c)} v={v} rotulo={rotulo(v)} aoTocar={aoTocar} />)}
        </ul>
      )}
    </section>
  );
}
