// Nome de quem está logado, guardado ao entrar (specs/011). Só para exibir: o servidor grava o nome do cadastro.
const CHAVE = "nc-nome";
export const lerNome = () => (typeof localStorage === "undefined" ? "" : (localStorage.getItem(CHAVE) ?? ""));
export const guardarNome = (nome: string) => localStorage.setItem(CHAVE, nome.trim());
export const apagarNome = () => localStorage.removeItem(CHAVE);

/** O nome da sessão, para as chamadas que ainda mandam `autor` (o servidor ignora). */
export const exigirNome = (): string => lerNome();
