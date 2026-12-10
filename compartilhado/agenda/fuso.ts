// Horário da obra como "momento": minutos desde 1970-01-01 00:00 no relógio de Brasília.
// shortcut: deslocamento fixo de -3 h (o Brasil não tem horário de verão desde 2019); usar Intl se voltar.
const DESLOCAMENTO = -180;
export const DIA = 1440;

export const deIso = (iso: string): number => Math.round(Date.parse(iso) / 60_000) + DESLOCAMENTO;
export const deData = (d: Date | number): number => Math.round(Number(d) / 60_000) + DESLOCAMENTO;

const dois = (n: number) => String(n).padStart(2, "0");

/** aaaa-mm-dd do dia do momento. */
export const diaIso = (m: number): string => new Date(Math.floor(m / DIA) * DIA * 60_000).toISOString().slice(0, 10);

export const paraIso = (m: number): string => `${diaIso(m)}T${dois(Math.floor(minutoDoDia(m) / 60))}:${dois(minutoDoDia(m) % 60)}:00-03:00`;

export const minutoDoDia = (m: number): number => ((m % DIA) + DIA) % DIA;
export const comecoDoDia = (m: number): number => m - minutoDoDia(m);
export const inicioDoDia = (dia: string): number => Date.parse(`${dia}T00:00:00Z`) / 60_000;

/** 0 = domingo … 6 = sábado. 1970-01-01 foi quinta. */
export const diaDaSemana = (m: number): number => (Math.floor(m / DIA) + 4) % 7;
