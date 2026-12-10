"use client";
import { RefreshCw } from "lucide-react";
import { FECHADAS, type Tarefa } from "@/compartilhado/agenda/tipos";
import { diaDaSemana, inicioDoDia } from "@/compartilhado/agenda/fuso";
import { dataBR } from "@/compartilhado/dominio/datas";
import { hojeSP, proximoDiaUtil, somarDias } from "@/front/lib/agenda";
import { useAgenda } from "@/front/lib/useAgenda";
import Botao from "../ui/Botao";
import { estadoDaCarga } from "../ui/Estado";
import CartaoTarefa from "./CartaoTarefa";
import PorTurno from "./PorTurno";

const SEMANA = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

/** Próximo dia útil para confirmar, mover ou cancelar (R13, R14), e o que ficou para trás (R15). */
export default function Planejar({ versao, aoMudar }: { versao: number; aoMudar: () => void }) {
  const hoje = hojeSP();
  const dia = proximoDiaUtil(hoje);
  const proximo = useAgenda(dia, dia, versao);
  const atras = useAgenda(somarDias(hoje, -7), somarDias(hoje, -1), versao);
  const atualizar = () => { proximo.carregar(); atras.carregar(); };
  const mudou = (lista: typeof proximo) => (t: Tarefa) => {
    lista.trocar(t);
    aoMudar();
  };
  const pendentes = atras.tarefas?.filter((t) => !FECHADAS.includes(t.status)) ?? null;
  return (
    <>
      <section className="dia" aria-labelledby="planejar-titulo">
        <div className="cabeca">
          <h2 id="planejar-titulo">{SEMANA[diaDaSemana(inicioDoDia(dia))]}, {dataBR(dia)}</h2>
          <Botao variante="peq" icone={RefreshCw} onClick={atualizar}>{proximo.lendo || atras.lendo ? "Atualizando…" : "Atualizar"}</Botao>
        </div>
        {estadoDaCarga(proximo.erro, !!proximo.tarefas, "Lendo a agenda no Notion…") ?? (
          <PorTurno tarefas={proximo.tarefas!} vazio="Nada marcado ainda." cartao={(t) => (
            <CartaoTarefa key={t.pagina} tarefa={t} acoes={t.status === "Cancelada" ? [] : ["confirmar", "mover", "cancelar"]} aoMudar={mudou(proximo)} />
          )} />
        )}
      </section>
      <section className="dia" aria-labelledby="atras-titulo">
        <h2 id="atras-titulo">Ficou para trás</h2>
        {estadoDaCarga(atras.erro, !!pendentes, "Procurando o que ficou para trás…") ?? (
          pendentes!.length ? (
            <ul className="tarefas">
              {pendentes!.map((t) => (
                <CartaoTarefa key={t.pagina} tarefa={t} acoes={["reagendar", "cancelar"]} aoMudar={mudou(atras)} />
              ))}
            </ul>
          ) : <p className="vazio">Nada ficou para trás nos últimos 7 dias.</p>
        )}
      </section>
    </>
  );
}
