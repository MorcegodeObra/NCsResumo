// Tipos compartilhados pela interface e pelo servidor (data-model.md, contracts/api.md).
import type { LocalRonda } from "../obra/tipos";

export type Origem = "fvs" | "fiscalizacao";
export type SituacaoNC = "aberta" | "corrigida" | "concluida";
export type Coluna = "aberto" | "corrigido" | "concluido";
export type Papel = "equipe" | "coordenador" | "dono";
export type Categoria = "recorrente" | "projeto";

/** Pacote como sai do navegador na importação (campos já formatados). */
export interface PacoteImportado {
  codigo: string;
  tarefa: string;
  tarefaCompleta?: string; // specs/010 R2; falta em aba aberta antes do deploy
  bloco: string;
  pavimento: string;
  equipes: string;
}

/** NC como sai do navegador na importação (uma por Identificador Vínculo Problema). */
export interface NCImportada {
  id: string;
  codigoPacote: string;
  idItem: string;
  item: string;
  origem: Origem;
  tipo: string;
  descricao: string;
  sublocal: string;
  prazo: string | null; // aaaa-mm-dd
  dataCorrecao: string | null; // aaaa-mm-dd
  situacaoItem: string; // REPROVADA, APROVADA…
  ultimaInspecao: string | null; // aaaa-mm-ddThh:mm:ss
  abertaEm?: string | null; // aaaa-mm-dd, primeira inspeção (specs/010 R12)
}

export interface CargaImportacao {
  pacotes: PacoteImportado[];
  ncs: NCImportada[];
}

export interface LinhaCard {
  texto: string;
  ncs: string[]; // ids das NCs que a linha cobre
}

export interface NCVisao {
  id: string;
  item: string;
  tipo: string;
  descricao: string;
  sublocal: string;
  prazo: string | null;
  situacao: "aberta" | "corrigida";
  marcadaPor: string | null;
  arquivadaEm: string | null; // só nas NCs de PacoteVisao.arquivadas (specs/005)
}

export interface PacoteVisao {
  codigo: string;
  tarefa: string;
  bloco: string;
  pavimento: string;
  equipes: string;
  coluna: Coluna;
  origem: Origem;
  prazo: string | null;
  saiuEm: string | null;
  concluidoEm: string | null; // conclusão dada pelo dono
  arquivadoEm: string | null; // arquivo do dono: do card ou de todas as NCs visíveis (specs/005)
  urgente: boolean;
  categoria: Categoria | null; // Recorrente ou Projeto (specs/006); só fora de Concluído e do arquivo
  recenteEm: string | null; // entrada da NC visível mais nova
  abertoEm: string | null; // aaaa-mm-dd, abertura da NC visível mais antiga (specs/010 R13)
  celula: LocalRonda | null; // célula da Ronda (specs/010 R1)
  arquivadas: NCVisao[]; // NCs arquivadas uma a uma, ainda não concluídas pela planilha
  linhas: LinhaCard[];
  resumoIA: boolean;
  ncs: NCVisao[];
  resolucao: string;
}

/** Pacote inteiro concluído desde a penúltima importação, para tirar do quadro (specs/008 R23). */
export interface PacoteResolvido {
  codigo: string;
  tarefa: string;
  bloco: string;
  pavimento: string;
}

export const idsAbertas = (p: PacoteVisao) => p.ncs.filter((n) => n.situacao === "aberta").map((n) => n.id);

/** Edição da equipe (specs/003); só o que mudou, e vazio volta ao valor da planilha. */
export type CampoPacote = "equipes" | "tarefa" | "bloco" | "pavimento" | "prazo";
export interface AjusteNC {
  id: string;
  descricao?: string;
  sublocal?: string;
}
export interface AjustesPacote {
  pacote: Partial<Record<CampoPacote, string>>;
  ncs: AjusteNC[];
}

export interface EventoVisao {
  tipo: string;
  idNc: string | null;
  detalhe: Record<string, unknown>;
  autor: string;
  em: string;
}

export interface Contagens {
  pacotes: number;
  novos: number;
  saidos: number;
  voltaram: number;
  ncs: number;
  ncsNovas: number;
  ncsMudaram: number;
}
