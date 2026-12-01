import type { Papel } from "@/compartilhado/dominio/tipos";
import { ErroApi, json, type ClienteHttp } from "./ClienteHttp";

export class ApiSessao {
  constructor(private readonly http: ClienteHttp) {}

  async entrar(senha: string): Promise<Papel> {
    return (await this.http.chamar<{ papel: Papel }>("/api/sessao", { ...json("POST", { senha }), login: true })).papel;
  }

  sair(): Promise<unknown> {
    return this.http.chamar("/api/sessao", json("DELETE"));
  }

  /** Papel da sessão atual, ou null se não houver sessão. */
  async papel(): Promise<Papel | null> {
    try {
      return (await this.http.chamar<{ papel: Papel }>("/api/sessao", { login: true })).papel;
    } catch (e) {
      if (e instanceof ErroApi && e.status === 401) return null;
      throw e;
    }
  }
}
