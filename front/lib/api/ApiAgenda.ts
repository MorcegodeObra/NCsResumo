import type { PedidoLancar, PedidoMudar, RespostaLancar, Sugestoes, Tarefa } from "@/compartilhado/agenda/tipos";
import { json, type ClienteHttp } from "./ClienteHttp";

/** Agenda do dono no Notion (specs/008, contracts/api.md). */
export class ApiAgenda {
  constructor(private readonly http: ClienteHttp) {}

  async listar(de: string, ate: string): Promise<Tarefa[]> {
    return (await this.http.chamar<{ tarefas: Tarefa[] }>(`/api/agenda?de=${de}&ate=${ate}`)).tarefas;
  }

  lancar(p: PedidoLancar): Promise<RespostaLancar> {
    return this.http.chamar("/api/agenda", json("POST", p));
  }

  /** `{ tarefa }`, ou uma situação quando é mover. `ronda: "falhou"`: concluída, mas a FVS não foi marcada (specs/010). */
  mudar(pagina: string, p: PedidoMudar): Promise<{ tarefa: Tarefa; ronda?: "falhou" } | RespostaLancar> {
    return this.http.chamar(`/api/agenda/${encodeURIComponent(pagina)}`, json("PATCH", p));
  }

  sugestoes(): Promise<Sugestoes> {
    return this.http.chamar("/api/agenda/sugestoes");
  }
}
