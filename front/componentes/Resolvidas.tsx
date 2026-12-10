"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { pacotesApi } from "@/front/lib/api";
import { estadoDaCarga } from "./ui/Estado";
import type { PacoteResolvido } from "@/compartilhado/dominio/tipos";

/** Pacotes inteiros concluídos desde a penúltima importação, resumidos, para tirar do quadro (specs/008 R23). */
export default function Resolvidas() {
  const [lista, setLista] = useState<PacoteResolvido[] | null>(null);
  const [erro, setErro] = useState("");
  useEffect(() => {
    pacotesApi.resolvidas().then(setLista, (e) => setErro(e instanceof Error ? e.message : "Não foi possível carregar os concluídos."));
  }, []);
  const estado = estadoDaCarga(erro, !!lista, "Carregando os concluídos…");
  if (estado || !lista) return estado;
  if (!lista.length) return <p className="vazio">Nenhum pacote concluído desde a penúltima importação.</p>;
  return (
    <>
      <p className="cinza">Desde a penúltima importação. A lista vale até você importar de novo.</p>
      <div className="resolvidas">
        {lista.map((p) => (
          <article key={p.codigo} aria-label={`Pacote ${p.codigo}`} className="resolvido">
            <h3><Link href={`/cards/${p.codigo}`}>{p.bloco} · {p.pavimento}</Link></h3>
            <p className="cinza">{p.tarefa} · {p.codigo}</p>
          </article>
        ))}
      </div>
    </>
  );
}
