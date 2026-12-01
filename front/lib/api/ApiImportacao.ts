import type { CargaImportacao, Contagens } from "@/compartilhado/dominio/tipos";
import { json, type ClienteHttp } from "./ClienteHttp";

export class ApiImportacao {
  constructor(private readonly http: ClienteHttp) {}

  async enviar(autor: string, carga: CargaImportacao): Promise<Contagens> {
    return (await this.http.chamar<{ contagens: Contagens }>("/api/importacoes", json("POST", { autor, ...carga }))).contagens;
  }
}
