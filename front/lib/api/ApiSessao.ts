import type { Papel } from "@/compartilhado/dominio/tipos";
import { ErroApi, json, type ClienteHttp } from "./ClienteHttp";

/** Quem está logado, como o servidor devolve (specs/011). */
export interface SessaoAtual {
  nome: string;
  papel: Papel;
}
export interface Pessoa extends SessaoAtual {
  id: number;
  email: string;
  ativa: boolean;
}

export class ApiSessao {
  constructor(private readonly http: ClienteHttp) {}

  entrar(email: string, senha: string): Promise<SessaoAtual> {
    return this.http.chamar<SessaoAtual>("/api/sessao", { ...json("POST", { email, senha }), login: true });
  }

  sair(): Promise<unknown> {
    return this.http.chamar("/api/sessao", json("DELETE"));
  }

  /** A sessão atual, ou null se não houver. */
  async atual(): Promise<SessaoAtual | null> {
    try {
      return await this.http.chamar<SessaoAtual>("/api/sessao", { login: true });
    } catch (e) {
      if (e instanceof ErroApi && e.status === 401) return null;
      throw e;
    }
  }

  trocarSenha(atual: string, nova: string): Promise<unknown> {
    return this.http.chamar("/api/sessao/senha", json("PUT", { atual, nova }));
  }

  // Tela Pessoas, só o dono (specs/011 R4)
  async pessoas(): Promise<Pessoa[]> {
    return (await this.http.chamar<{ pessoas: Pessoa[] }>("/api/pessoas")).pessoas;
  }
  async cadastrar(p: { nome: string; email: string; papel: Papel; senha: string }): Promise<Pessoa> {
    return (await this.http.chamar<{ pessoa: Pessoa }>("/api/pessoas", json("POST", p))).pessoa;
  }
  async mudar(id: number, m: Partial<{ nome: string; papel: Papel; ativa: boolean; senha: string }>): Promise<Pessoa> {
    return (await this.http.chamar<{ pessoa: Pessoa }>(`/api/pessoas/${id}`, json("PATCH", m))).pessoa;
  }
}
