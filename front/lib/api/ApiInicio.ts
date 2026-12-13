import type { RespostaInicio } from "@/compartilhado/dominio/inicio";
import type { ClienteHttp } from "./ClienteHttp";

export class ApiInicio {
  constructor(private readonly http: ClienteHttp) {}
  ler(): Promise<RespostaInicio> {
    return this.http.chamar<RespostaInicio>("/api/inicio");
  }
}
