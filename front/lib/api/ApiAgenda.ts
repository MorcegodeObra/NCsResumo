import type { PedidoLancar, PedidoMudar, RespostaLancar, Tarefa } from "@/compartilhado/agenda/tipos";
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

  /** `{ tarefa }`, ou uma situação quando é mover. */
  mudar(pagina: string, p: PedidoMudar): Promise<{ tarefa: Tarefa } | RespostaLancar> {
    return this.http.chamar(`/api/agenda/${encodeURIComponent(pagina)}`, json("PATCH", p));
  }
}
