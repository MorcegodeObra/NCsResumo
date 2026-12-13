// Tema claro/escuro (specs/011 R12, contracts/tema.md). Sem escolha guardada, vale o escuro.
export type Tema = "escuro" | "claro";
export const CHAVE_TEMA = "nc-tema";

export const lerTema = (): Tema => (typeof localStorage !== "undefined" && localStorage.getItem(CHAVE_TEMA) === "claro" ? "claro" : "escuro");

export function aplicarTema(t: Tema): void {
  localStorage.setItem(CHAVE_TEMA, t);
  document.documentElement.dataset.tema = t;
}

/** Roda no <head> antes da primeira pintura, para a página não piscar no tema errado. */
export const SCRIPT_TEMA = `try{if(localStorage.getItem("${CHAVE_TEMA}")==="claro")document.documentElement.dataset.tema="claro"}catch(e){}`;
