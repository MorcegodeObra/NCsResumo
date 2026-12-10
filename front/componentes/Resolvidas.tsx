"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { pacotesApi } from "@/front/lib/api";
import { estadoDaCarga } from "./ui/Estado";
import type { PacoteResolvido } from "@/compartilhado/dominio/tipos";

/** Cards com NC resolvida desde a penúltima importação, resumidos, para tirar do quadro (specs/008 R23). */
export default function Resolvidas() {
  const [lista, setLista] = useState<PacoteResolvido[] | null>(null);
  const [erro, setErro] = useState("");
  useEffect(() => {
    pacotesApi.resolvidas().then(setLista, (e) => setErro(e instanceof Error ? e.message : "Não foi possível carregar as resolvidas."));
  }, []);
  const estado = estadoDaCarga(erro, !!lista, "Carregando as resolvidas…");
  if (estado || !lista) return estado;
  if (!lista.length) return <p className="vazio">Nada resolvido desde a penúltima importação.</p>;
  return (
    <>
      <p className="cinza">Desde a penúltima importação. A lista vale até você importar de novo.</p>
      <div className="resolvidas">
        {lista.map((p) => (
          <article key={p.codigo} aria-label={`Pacote ${p.codigo}`} className={`resolvido${p.saiu ? " inteiro" : ""}`}>
            <h3><Link href={`/cards/${p.codigo}`}>{p.bloco} · {p.pavimento}</Link></h3>
            <p className="cinza">{p.tarefa} · {p.codigo}</p>
            {p.saiu && <p className="selo">Tirar o card inteiro</p>}
            <ul>
              {p.ncs.map((n) => (
                <li key={n.id}>
                  <strong>{n.sublocal}</strong> {n.descricao || n.item}{" "}
                  <small>({n.por === "importação" ? "pela planilha" : `marcada por ${n.por}`})</small>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </>
  );
}
