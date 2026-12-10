"use client";
import { RefreshCw } from "lucide-react";
import { FECHADAS } from "@/compartilhado/agenda/tipos";
import { hojeSP } from "@/front/lib/agenda";
import { useAgenda } from "@/front/lib/useAgenda";
import Botao from "../ui/Botao";
import { estadoDaCarga } from "../ui/Estado";
import CartaoTarefa from "./CartaoTarefa";
import PorTurno from "./PorTurno";

/** As duas bases de hoje, por horário (R16, R17). */
export default function Hoje({ versao, aoMudar }: { versao: number; aoMudar: () => void }) {
  const hoje = hojeSP();
  const { tarefas, erro, lendo, carregar, trocar } = useAgenda(hoje, hoje, versao);
  const estado = estadoDaCarga(erro, !!tarefas, "Lendo a agenda no Notion…");
  return (
    <section className="dia" aria-labelledby="hoje-titulo">
      <div className="cabeca">
        <h2 id="hoje-titulo">Hoje</h2>
        <Botao variante="peq" icone={RefreshCw} onClick={carregar}>{lendo ? "Atualizando…" : "Atualizar"}</Botao>
      </div>
      {estado ?? (
        <PorTurno tarefas={tarefas!} vazio="Nada marcado para hoje." cartao={(t) => (
          <CartaoTarefa key={t.pagina} tarefa={t} acoes={FECHADAS.includes(t.status) ? [] : ["concluir"]} aoMudar={(n) => { trocar(n); aoMudar(); }} />
        )} />
      )}
    </section>
  );
}
