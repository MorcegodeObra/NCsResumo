import type { Coluna, PacoteVisao, Papel } from "@/compartilhado/dominio/tipos";
import { idsAbertas } from "@/compartilhado/dominio/tipos";
import { pacotesApi } from "./api";
import { exigirNome } from "./nome";

export interface Movimento {
  destino: Coluna;
  nome: string;
  executar: () => Promise<PacoteVisao>;
}

/** O único passo que o papel pode dar com o pacote, se houver; vale para o botão e para o arrastar. */
export function movimento(p: PacoteVisao, papel: Papel): Movimento | null {
  if (p.coluna === "aberto")
    return { destino: "corrigido", nome: "Mover para Corrigido", executar: async () => pacotesApi.marcar(p.codigo, exigirNome(), idsAbertas(p)) };
  if (papel !== "dono") return null;
  if (p.coluna === "corrigido") return { destino: "concluido", nome: "Mover para Concluído", executar: () => pacotesApi.concluir(p.codigo) };
  // Concluído pela planilha não tem conclusão do dono para desfazer.
  if (p.concluidoEm && !p.saiuEm && p.ncs.length) {
    // Desmarcar derruba a conclusão no servidor; NC corrigida pela planilha não volta, e aí o card só volta a Corrigido.
    const marcadas = p.ncs.filter((n) => n.marcadaPor).map((n) => n.id);
    return marcadas.length
      ? { destino: "aberto", nome: "Voltar para Aberto", executar: () => pacotesApi.desmarcar(p.codigo, exigirNome(), marcadas) }
      : { destino: "corrigido", nome: "Voltar para Corrigido", executar: () => pacotesApi.reabrir(p.codigo) };
  }
  return null;
}
