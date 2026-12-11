import type { CampoRonda, CelulaRonda, Estado, LocalRonda } from "@/compartilhado/obra/tipos";
import { json, type ClienteHttp } from "./ClienteHttp";

/** Ronda da obra (specs/009, contracts/api.md). Só o dono. */
export class ApiRonda {
  constructor(private readonly http: ClienteHttp) {}

  async listar(): Promise<CelulaRonda[]> {
    return (await this.http.chamar<{ celulas: CelulaRonda[] }>("/api/ronda")).celulas;
  }

  async mudar(autor: string, l: LocalRonda, campo: CampoRonda, valor: Estado): Promise<CelulaRonda> {
    const corpo = { autor, bloco: l.bloco, pavimento: l.pavimento, servico: l.servico, campo, valor };
    return (await this.http.chamar<{ celula: CelulaRonda }>("/api/ronda/celula", json("PUT", corpo))).celula;
  }
}
