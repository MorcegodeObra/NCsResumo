import type { Papel } from "./tipos";

// Hierarquia pedida pelo dono em 14/12/2026: um dono; ele cadastra coordenadores e colaboradores,
// o coordenador cadastra colaboradores, e cada um só mexe em quem fica abaixo.
export const NIVEL: Record<Papel, number> = { equipe: 0, coordenador: 1, dono: 2 };
export const NOME_PAPEL: Record<Papel, string> = { equipe: "Colaborador", coordenador: "Coordenador", dono: "Dono" };

/** Papéis que quem tem `meu` pode dar, e de quem pode cadastrar ou mudar: só os abaixo do seu. */
export const papeisAbaixo = (meu: Papel): Papel[] => (Object.keys(NIVEL) as Papel[]).filter((p) => NIVEL[p] < NIVEL[meu]);
export const alcanca = (meu: Papel, de: Papel) => NIVEL[de] < NIVEL[meu];
