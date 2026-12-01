import "server-only";
import { banco as bancoProducao, type Banco } from "../banco";
import { LeituraPacotes } from "../pacotes/LeituraPacotes";
import { ServicoArquivo } from "./ServicoArquivo";
import { ServicoConclusao } from "./ServicoConclusao";
import { ServicoEdicao } from "./ServicoEdicao";
import { ServicoExclusao } from "./ServicoExclusao";
import { ServicoImportacao } from "./ServicoImportacao";
import { ServicoMarcacoes } from "./ServicoMarcacoes";
import { ServicoResumo } from "./ServicoResumo";

/** Raiz de composição: o único lugar que liga os serviços ao banco. Criar é barato; cada requisição monta os seus. */
export function servicos(banco: Banco = bancoProducao()) {
  return {
    leitura: new LeituraPacotes(banco),
    importacao: new ServicoImportacao(banco),
    conclusao: new ServicoConclusao(banco),
    arquivo: new ServicoArquivo(banco),
    marcacoes: new ServicoMarcacoes(banco),
    edicao: new ServicoEdicao(banco),
    resumo: new ServicoResumo(banco),
    exclusao: new ServicoExclusao(banco),
  };
}
export type Servicos = ReturnType<typeof servicos>;
