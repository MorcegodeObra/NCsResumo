import type { AjustesPacote, Categoria, EventoVisao, PacoteResolvido, PacoteVisao } from "@/compartilhado/dominio/tipos";
import { json, type ClienteHttp } from "./ClienteHttp";

/** Leitura e ações no pacote. As que são só do dono o servidor recusa com 403 para a equipe. */
export class ApiPacotes {
  constructor(private readonly http: ClienteHttp) {}

  async listar(): Promise<PacoteVisao[]> {
    return (await this.http.chamar<{ pacotes: PacoteVisao[] }>("/api/pacotes")).pacotes;
  }

  async resolvidas(): Promise<PacoteResolvido[]> {
    return (await this.http.chamar<{ pacotes: PacoteResolvido[] }>("/api/pacotes/resolvidas")).pacotes;
  }

  async historico(codigo: string): Promise<EventoVisao[]> {
    return (await this.http.chamar<{ eventos: EventoVisao[] }>(`/api/pacotes/${codigo}/historico`)).eventos;
  }

  // ---- Equipe e dono ----

  marcar(codigo: string, autor: string, ncs: string[]) {
    return this.acao(codigo, "marcacoes", json("POST", { autor, ncs }));
  }
  desmarcar(codigo: string, autor: string, ncs: string[]) {
    return this.acao(codigo, "marcacoes", json("DELETE", { autor, ncs }));
  }
  definirCategoria(codigo: string, autor: string, categoria: Categoria | null) {
    return this.acao(codigo, "categoria", json("PUT", { autor, categoria }));
  }
  ajustar(codigo: string, autor: string, a: AjustesPacote) {
    return this.acao(codigo, "ajustes", json("PUT", { autor, ...a }));
  }

  // ---- Só o dono ----

  concluir(codigo: string) {
    return this.acao(codigo, "conclusao", json("POST"));
  }
  reabrir(codigo: string) {
    return this.acao(codigo, "conclusao", json("DELETE"));
  }
  arquivar(codigo: string) {
    return this.acao(codigo, "arquivo", json("POST"));
  }
  desarquivar(codigo: string) {
    return this.acao(codigo, "arquivo", json("DELETE"));
  }
  arquivarNc(codigo: string, id: string) {
    return this.acao(codigo, `ncs/${encodeURIComponent(id)}/arquivo`, json("POST"));
  }
  desarquivarNc(codigo: string, id: string) {
    return this.acao(codigo, `ncs/${encodeURIComponent(id)}/arquivo`, json("DELETE"));
  }
  definirUrgencia(codigo: string, urgente: boolean) {
    return this.acao(codigo, "urgencia", json("PUT", { urgente }));
  }
  definirResolucao(codigo: string, texto: string) {
    return this.acao(codigo, "resolucao", json("PUT", { texto }));
  }

  /** Resumo da IA; com `aviso`, a IA falhou e o card continua com o resumo local. */
  resumir(codigo: string) {
    return this.http.chamar<{ pacote: PacoteVisao; aviso?: string }>(`/api/pacotes/${codigo}/resumo`, json("POST"));
  }

  excluir(codigo: string) {
    return this.http.chamar(`/api/pacotes/${codigo}`, json("DELETE"));
  }

  private async acao(codigo: string, caminho: string, init: RequestInit): Promise<PacoteVisao> {
    return (await this.http.chamar<{ pacote: PacoteVisao }>(`/api/pacotes/${codigo}/${caminho}`, init)).pacote;
  }
}
