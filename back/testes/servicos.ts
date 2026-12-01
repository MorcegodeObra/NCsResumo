// Atalhos de teste com a assinatura das funções de antes da 007: (banco, ...args) chamando o serviço certo.
import type { Banco, Consultor } from "@/back/servidor/banco";
import { LeituraPacotes } from "@/back/servidor/pacotes/LeituraPacotes";
import { servicos } from "@/back/servidor/servicos";
import type { AjustesPacote, CargaImportacao, Categoria, LinhaCard } from "@/compartilhado/dominio/tipos";

const s = (b: Banco) => servicos(b);
export const importar = (b: Banco, autor: string, c: CargaImportacao) => s(b).importacao.importar(autor, c);
export const listarPacotes = (b: Banco) => s(b).leitura.listar();
export const buscarPacote = (b: Consultor, codigo: string) => new LeituraPacotes(b).buscar(codigo);
export const historico = (b: Consultor, codigo: string) => new LeituraPacotes(b).historico(codigo);
export const concluir = (b: Banco, codigo: string) => s(b).conclusao.concluir(codigo);
export const reabrir = (b: Banco, codigo: string) => s(b).conclusao.reabrir(codigo);
export const arquivar = (b: Banco, codigo: string) => s(b).arquivo.arquivar(codigo);
export const desarquivar = (b: Banco, codigo: string) => s(b).arquivo.desarquivar(codigo);
export const arquivarNc = (b: Banco, codigo: string, id: string) => s(b).arquivo.arquivarNc(codigo, id);
export const desarquivarNc = (b: Banco, codigo: string, id: string) => s(b).arquivo.desarquivarNc(codigo, id);
export const marcar = (b: Banco, codigo: string, autor: string, ncs: string[]) => s(b).marcacoes.marcar(codigo, autor, ncs);
export const desmarcar = (b: Banco, codigo: string, autor: string, ncs: string[]) => s(b).marcacoes.desmarcar(codigo, autor, ncs);
export const ajustar = (b: Banco, codigo: string, autor: string, a: AjustesPacote) => s(b).edicao.ajustar(codigo, autor, a);
export const definirResolucao = (b: Banco, codigo: string, texto: string) => s(b).edicao.definirResolucao(codigo, texto);
export const definirUrgencia = (b: Banco, codigo: string, urgente: boolean) => s(b).edicao.definirUrgencia(codigo, urgente);
export const definirCategoria = (b: Banco, codigo: string, autor: string, c: Categoria | null) => s(b).edicao.definirCategoria(codigo, autor, c);
export const salvarResumo = (b: Banco, codigo: string, linhas: LinhaCard[], assinatura: string) => s(b).resumo.salvar(codigo, linhas, assinatura);
export const excluirPacote = (b: Banco, codigo: string) => s(b).exclusao.excluir(codigo);
