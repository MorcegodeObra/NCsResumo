import type { PacoteVisao } from "@/compartilhado/dominio/tipos";
import { pacotesApi } from "./api";

const MAX_FALHAS_SEGUIDAS = 3;
// O plano gratuito da IA limita os tokens por minuto; esperar um pouco libera a cota.
const ESPERA_LIMITE_MS = 20_000;
const MAX_ESPERAS = 3;
// shortcut: reconhece o limite pela mensagem do servidor ("Falha na API de IA (429)."); se o back mudar o texto, trocar por um campo próprio.
const ehLimite = (aviso?: string) => !!aviso && aviso.includes("(429)");
const pausa = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Resume um pacote por vez (limite da IA); quem já tem resumo válido ou está em Concluído fica de fora. Devolve o resultado em texto. */
export async function resumirFila(
  pacotes: PacoteVisao[],
  onProgresso: (texto: string) => void,
  onPacote: (p: PacoteVisao) => void,
  esperar: (ms: number) => Promise<void> = pausa,
): Promise<string> {
  const fila = pacotes.filter((p) => p.coluna !== "concluido" && !p.resumoIA);
  if (!fila.length) return "Todos os cards já têm o resumo da IA.";
  let feitos = 0;
  let falhas = 0;
  let ultimoAviso = "";
  for (const [i, p] of fila.entries()) {
    onProgresso(`Resumindo com IA: ${i + 1} de ${fila.length}…`);
    let resumido = false;
    try {
      let { pacote, aviso } = await pacotesApi.resumir(p.codigo);
      for (let n = 0; ehLimite(aviso) && n < MAX_ESPERAS; n++) {
        onProgresso(`Limite de uso da IA atingido; aguardando ${ESPERA_LIMITE_MS / 1000} s para continuar (${i + 1} de ${fila.length})…`);
        await esperar(ESPERA_LIMITE_MS);
        ({ pacote, aviso } = await pacotesApi.resumir(p.codigo));
      }
      onPacote(pacote);
      resumido = pacote.resumoIA && !aviso;
      if (aviso) ultimoAviso = aviso;
    } catch (e) {
      ultimoAviso = e instanceof Error ? e.message : "Não foi possível gerar o resumo.";
    }
    if (resumido) feitos++;
    falhas = resumido ? 0 : falhas + 1;
    if (falhas === MAX_FALHAS_SEGUIDAS) break;
  }
  const locais = fila.length - feitos;
  return (
    `${feitos} de ${fila.length} pacotes resumidos` +
    (locais ? `; ${locais} ${locais === 1 ? "ficou" : "ficaram"} com o resumo local.` : ".") +
    (ultimoAviso ? ` Último aviso: ${ultimoAviso}` : "")
  );
}
