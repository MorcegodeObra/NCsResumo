import "server-only";
import { banco as bancoProducao, type Banco } from "../banco";
import { AgendaNotion } from "../agenda/AgendaNotion";
import type { RepositorioAgenda } from "../agenda/RepositorioAgenda";
import { LeituraPacotes } from "../pacotes/LeituraPacotes";
import { ServicoAgenda } from "./ServicoAgenda";
import { ServicoArquivo } from "./ServicoArquivo";
import { ServicoConclusao } from "./ServicoConclusao";
import { ServicoEdicao } from "./ServicoEdicao";
import { ServicoExclusao } from "./ServicoExclusao";
import { ServicoImportacao } from "./ServicoImportacao";
import { ServicoLigacoes } from "./ServicoLigacoes";
import { ServicoMarcacoes } from "./ServicoMarcacoes";
import { ServicoPessoas } from "./ServicoPessoas";
import { ServicoResumo } from "./ServicoResumo";
import { ServicoRonda } from "./ServicoRonda";

/** Raiz de composição: o único lugar que liga os serviços ao banco. Criar é barato; cada requisição monta os seus. */
export function servicos(banco: Banco = bancoProducao(), agenda: RepositorioAgenda = new AgendaNotion()) {
  return {
    leitura: new LeituraPacotes(banco),
    importacao: new ServicoImportacao(banco),
    conclusao: new ServicoConclusao(banco),
    arquivo: new ServicoArquivo(banco),
    marcacoes: new ServicoMarcacoes(banco),
    edicao: new ServicoEdicao(banco),
    resumo: new ServicoResumo(banco),
    exclusao: new ServicoExclusao(banco),
    // A agenda das rotas é a ligada à Ronda e às NCs (specs/010); ela usa o ServicoAgenda por dentro.
    agenda: new ServicoLigacoes(banco, new ServicoAgenda(banco, agenda), agenda, new ServicoRonda(banco), new LeituraPacotes(banco)),
    ronda: new ServicoRonda(banco),
    pessoas: new ServicoPessoas(banco),
  };
}
export type Servicos = ReturnType<typeof servicos>;
