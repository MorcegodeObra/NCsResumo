// Dia e hora da agenda na tela, sempre no fuso da obra (o celular pode estar em outro).
import { DIA, deData, deIso, diaDaSemana, diaIso, inicioDoDia, minutoDoDia, paraIso } from "@/compartilhado/agenda/fuso";
import { dataBR } from "@/compartilhado/dominio/datas";
import type { Sugestao } from "@/compartilhado/agenda/tipos";

export const hojeSP = (agora = Date.now()) => diaIso(deData(agora));
export const somarDias = (dia: string, n: number) => diaIso(inicioDoDia(dia) + n * DIA);

export function proximoDiaUtil(dia: string): string {
  let m = inicioDoDia(dia) + DIA;
  while (diaDaSemana(m) % 6 === 0) m += DIA;
  return diaIso(m);
}

/** 90 → "1 h 30 min". */
export function duracaoTexto(min: number): string {
  const h = Math.floor(min / 60), m = min % 60;
  return [h && `${h} h`, (m || !h) && `${m} min`].filter(Boolean).join(" ");
}

/** Manhã antes das 12h, tarde depois; sem hora, o dia todo (specs/008 R24). */
export type Turno = "manha" | "tarde" | "dia";
export const turno = (t: { inicio: string | null }): Turno =>
  !t.inicio?.includes("T") ? "dia" : minutoDoDia(deIso(t.inicio)) < 12 * 60 ? "manha" : "tarde";

export const hora = (iso: string) => (iso.includes("T") ? paraIso(deIso(iso)).slice(11, 16) : "dia todo");

export function quando(t: { inicio: string | null; fim: string | null }): string {
  if (!t.inicio) return "sem data";
  const dia = dataBR(t.inicio.includes("T") ? paraIso(deIso(t.inicio)).slice(0, 10) : t.inicio);
  return `${dia}, ${hora(t.inicio)}${t.fim?.includes("T") ? `–${hora(t.fim)}` : ""}`;
}

/** "HH:MM" de agora no relógio da obra, arredondado para cima a 15 min (sugestão do "Terminou às", R25). */
export const agoraArredondado = (agora = Date.now()) => paraIso(Math.ceil(deData(agora) / 15) * 15).slice(11, 16);

/** Valor de <input type="datetime-local">, no relógio da obra. */
export const paraCampo = (iso: string) => paraIso(deIso(iso)).slice(0, 16);
export const doCampo = (v: string) => `${v}:00-03:00`;

/** Link de Agendar da ficha e da célula (specs/010 R9): a agenda abre com o lançamento preenchido. */
export const linkAgendar = (s: Sugestao) => `/agenda?agendar=${encodeURIComponent(JSON.stringify(s))}`;
/** A sugestão do link; fora do formato, nada (o servidor valida a ligação de novo). */
export function lerAgendar(busca: string): Sugestao | null {
  try {
    const s = JSON.parse(new URLSearchParams(busca).get("agendar") ?? "null");
    return s && typeof s.texto === "string" && s.ligacao ? { texto: s.texto.slice(0, 300), prazo: s.prazo ?? null, ligacao: s.ligacao } : null;
  } catch {
    return null;
  }
}
