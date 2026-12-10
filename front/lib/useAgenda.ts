import { useCallback, useEffect, useState } from "react";
import type { Tarefa } from "@/compartilhado/agenda/tipos";
import { agendaApi } from "./api";

/** Tarefas de um intervalo, lidas do Notion ao abrir, ao Atualizar e quando `versao` muda (R17). null = carregando. */
export function useAgenda(de: string, ate: string, versao: number) {
  const [tarefas, setTarefas] = useState<Tarefa[] | null>(null);
  const [erro, setErro] = useState("");
  const [lendo, setLendo] = useState(false);
  const carregar = useCallback(() => {
    setErro("");
    setLendo(true);
    agendaApi
      .listar(de, ate)
      .then(setTarefas, (e) => setErro(e instanceof Error ? e.message : "Não foi possível ler a agenda."))
      .finally(() => setLendo(false));
  }, [de, ate]);
  useEffect(carregar, [carregar, versao]);
  const trocar = (t: Tarefa) => setTarefas((ts) => ts && ts.map((x) => (x.pagina === t.pagina ? t : x)));
  return { tarefas, erro, lendo, carregar, trocar };
}
