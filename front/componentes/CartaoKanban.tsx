"use client";
import Link from "next/link";
import { Archive, Check, CircleCheckBig, DraftingCompass, Flame, MapPin, Repeat, Wrench, type LucideIcon } from "lucide-react";
import { NOME_CATEGORIA, NOME_COLUNA } from "./CartaoPacote";
import { aberta } from "@/compartilhado/dominio/datas";
import { hojeSP } from "@/front/lib/agenda";
import { pacotesApi } from "@/front/lib/api";
import { movimento } from "@/front/lib/mover";
import { exigirNome } from "@/front/lib/nome";
import { useAcao } from "@/front/lib/useAcao";
import Trava from "./Trava";
import type { Categoria, PacoteVisao, Papel } from "@/compartilhado/dominio/tipos";

interface Props {
  p: PacoteVisao;
  papel: Papel;
  onMudou: (p: PacoteVisao) => void;
  onArrastar: (p: PacoteVisao | null) => void;
}

interface Atalho {
  nome: string;
  Icone: LucideIcon;
  ligado?: boolean;
  confirmar?: string; // pergunta antes: o card some do quadro
  executar: () => Promise<PacoteVisao>;
}

/** Card do quadro: só o local e o serviço. Clicar abre a ficha; arrastar, o botão ou os ícones levam o card para onde ele vai. */
export default function CartaoKanban({ p, papel, onMudou, onArrastar }: Props) {
  const { ocupado, erro, fazer } = useAcao();
  const mov = movimento(p, papel);
  const dono = papel === "dono";
  const categoria = (c: Categoria, Icone: LucideIcon): Atalho => ({
    nome: p.categoria === c ? `Tirar de ${NOME_CATEGORIA[c]}` : `Enviar para ${NOME_CATEGORIA[c]}`,
    Icone,
    ligado: p.categoria === c,
    executar: () => pacotesApi.definirCategoria(p.codigo, exigirNome(), p.categoria === c ? null : c),
  });
  const atalhos: Atalho[] = [
    ...(mov?.destino === "corrigido" ? [{ nome: mov.nome, Icone: Check, executar: mov.executar }] : []),
    categoria("recorrente", Repeat),
    categoria("projeto", DraftingCompass),
    ...(mov?.destino === "concluido" ? [{ nome: mov.nome, Icone: CircleCheckBig, confirmar: "Concluir este card? Ele sai do kanban.", executar: mov.executar }] : []),
    ...(dono && p.ncs.length ? [{ nome: "Arquivar card", Icone: Archive, confirmar: "Arquivar este card? Ele vai para o Arquivo.", executar: () => pacotesApi.arquivar(p.codigo) }] : []),
    ...(dono ? [{ nome: p.urgente ? "Tirar urgência" : "Marcar como urgente", Icone: Flame, ligado: p.urgente, executar: () => pacotesApi.definirUrgencia(p.codigo, !p.urgente) }] : []),
  ];
  return (
    <article
      className={`enxuto ${p.origem} ${p.coluna}${p.urgente ? " urgente" : ""}`}
      aria-label={`Pacote ${p.codigo}`}
      aria-busy={ocupado}
      draggable // sempre dá para levar a uma categoria
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", p.codigo); // o Firefox só arrasta com dados
        onArrastar(p);
      }}
      onDragEnd={() => onArrastar(null)}
    >
      {p.categoria && <span className={`situacao ${p.coluna}`}>{NOME_COLUNA[p.coluna]}</span>}
      {p.urgente && (
        <span className="selo-urgente">
          <Flame aria-hidden size={13} /> Urgente
        </span>
      )}
      <h3>
        <MapPin aria-hidden size={15} />
        <Link href={`/cards/${p.codigo}`} draggable={false}>
          {p.bloco} · {p.pavimento}
        </Link>
      </h3>
      <p>
        <Wrench aria-hidden size={14} />
        {p.tarefa}
      </p>
      {p.abertoEm && <small className="aberta">{aberta(p.abertoEm, hojeSP())}</small>}
      <div className="acoes-card no-print">
        <span className="icones">
          {atalhos.map((a) => (
            <button
              key={a.nome}
              type="button"
              className={`botao icone${a.ligado ? " ligado" : ""}`}
              aria-label={a.nome}
              aria-pressed={a.ligado}
              title={a.nome}
              onClick={() => (!a.confirmar || confirm(a.confirmar)) && fazer(async () => onMudou(await a.executar()))}
            >
              <a.Icone aria-hidden size={16} />
            </button>
          ))}
        </span>
      </div>
      <Trava ativa={ocupado} />
      {erro && <p role="alert" className="erro">{erro}</p>}
    </article>
  );
}
