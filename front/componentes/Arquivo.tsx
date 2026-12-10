"use client";
import Link from "next/link";
import Botao from "./ui/Botao";
import { estadoDaCarga } from "./ui/Estado";
import SoDono from "./ui/SoDono";
import { ArchiveRestore } from "lucide-react";
import { pacotesApi } from "@/front/lib/api";
import { useAcao } from "@/front/lib/useAcao";
import Trava from "./Trava";
import { usePacotes } from "@/front/lib/usePacotes";
import { dataBR } from "@/compartilhado/dominio/datas";
import type { PacoteVisao } from "@/compartilhado/dominio/tipos";

/**
 * O que não vai ser resolvido: cards arquivados e NCs arquivadas de cards que seguem no kanban. Só o dono.
 * Abre numa janela da página Cards; `aoMudar` avisa a página do card desarquivado.
 */
export default function Arquivo({ aoMudar }: { aoMudar?: (p: PacoteVisao) => void }) {
  return (
    <SoDono>
      <ArquivoDono aoMudar={aoMudar} />
    </SoDono>
  );
}

function ArquivoDono({ aoMudar }: { aoMudar?: (p: PacoteVisao) => void }) {
  const { pacotes, erro, trocar } = usePacotes();
  const acao = useAcao();
  const estado = estadoDaCarga(erro, !!pacotes, "Carregando o arquivo…");
  if (estado || !pacotes) return estado;
  const cards = pacotes.filter((p) => p.arquivadoEm);
  const soltas = pacotes.filter((p) => !p.arquivadoEm && p.arquivadas.length);
  const fazer = (f: () => Promise<PacoteVisao>) =>
    acao.fazer(async () => {
      const p = await f();
      trocar(p);
      aoMudar?.(p);
    });
  const local = (p: PacoteVisao) => <Link href={`/cards/${p.codigo}`}>{p.bloco} · {p.pavimento} — {p.tarefa}</Link>;
  return (
    <div className="arquivo" aria-busy={acao.ocupado}>
      <Trava ativa={acao.ocupado} />
      {acao.erro && <p role="alert" className="erro">{acao.erro}</p>}
      <section aria-labelledby="arq-cards">
        <h2 id="arq-cards">Cards arquivados ({cards.length})</h2>
        {!cards.length && <p className="cinza">Nenhum card arquivado.</p>}
        <ul className="arquivadas">
          {cards.map((p) => (
            <li key={p.codigo}>
              <span>
                {local(p)}
                <small>arquivado em {dataBR(p.arquivadoEm)} · {p.ncs.length + p.arquivadas.length} NCs</small>
              </span>
              <Botao variante="peq" icone={ArchiveRestore} aria-label={`Desarquivar card ${p.codigo}`} onClick={() => fazer(() => pacotesApi.desarquivar(p.codigo))}>
                Desarquivar
              </Botao>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="arq-ncs">
        <h2 id="arq-ncs">NCs arquivadas ({soltas.reduce((t, p) => t + p.arquivadas.length, 0)})</h2>
        {!soltas.length && <p className="cinza">Nenhuma NC arquivada.</p>}
        <ul className="arquivadas">
          {soltas.flatMap((p) =>
            p.arquivadas.map((n) => (
              <li key={n.id}>
                <span>
                  {local(p)}
                  <strong> {n.sublocal}</strong> {n.descricao || n.item}
                  <small>arquivada em {dataBR(n.arquivadaEm)}</small>
                </span>
                <Botao variante="peq" icone={ArchiveRestore} aria-label={`Desarquivar NC ${n.id}`} onClick={() => fazer(() => pacotesApi.desarquivarNc(p.codigo, n.id))}>
                  Desarquivar
                </Botao>
              </li>
            )),
          )}
        </ul>
      </section>
    </div>
  );
}
