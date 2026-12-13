// Os clientes da API, todos sobre o mesmo ClienteHttp (a sessão expirada vale para todos).
import { ApiAgenda } from "./ApiAgenda";
import { ApiImportacao } from "./ApiImportacao";
import { ApiInicio } from "./ApiInicio";
import { ApiPacotes } from "./ApiPacotes";
import { ApiRonda } from "./ApiRonda";
import { ApiSessao } from "./ApiSessao";
import { ClienteHttp } from "./ClienteHttp";

export { ErroApi, json, ClienteHttp } from "./ClienteHttp";
export type { Pessoa, SessaoAtual } from "./ApiSessao";

export const http = new ClienteHttp();
export const sessaoApi = new ApiSessao(http);
export const importacaoApi = new ApiImportacao(http);
export const pacotesApi = new ApiPacotes(http);
export const agendaApi = new ApiAgenda(http);
export const rondaApi = new ApiRonda(http);
export const inicioApi = new ApiInicio(http);
