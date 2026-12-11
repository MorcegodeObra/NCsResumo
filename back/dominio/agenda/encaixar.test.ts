import { describe, expect, it } from "vitest";
import { conferir, encaixar, horarioReal } from "./encaixar";
import { deIso, paraIso } from "@/compartilhado/agenda/fuso";

const m = (s: string) => deIso(`${s}:00-03:00`);
const iv = (a: string, b: string) => ({ inicio: m(a), fim: m(b) });
// Quinta, 10/12/2026, 10h30. Ocupado das 8h às 12h e das 13h às 15h15 (spec.md, critérios de aceite).
const AGORA = m("2026-12-10T10:30");
const OCUPADOS = [iv("2026-12-10T08:00", "2026-12-10T12:00"), iv("2026-12-10T13:00", "2026-12-10T15:15")];
const horario = (r: ReturnType<typeof encaixar>) => (r.situacao === "ok" ? [paraIso(r.inicio).slice(0, 16), paraIso(r.fim).slice(11, 16)] : r.situacao);

describe("encaixar", () => {
  it.each([
    ["A1 montar ficha", 30, ["2026-12-10T15:15", "15:45"]],
    ["A2 graute", 75, ["2026-12-10T15:15", "16:30"]],
    ["A3 fichas de medição, 2 h: hoje passaria das 17h", 120, ["2026-12-11T08:00", "10:00"]],
    ["A4 fiscalização completa", 300, ["2026-12-11T08:00", "13:00"]],
    ["A7 não reconhecida", 60, ["2026-12-10T15:15", "16:15"]],
  ])("%s", (_, dur, esperado) => expect(horario(encaixar(dur, OCUPADOS, AGORA))).toEqual(esperado));

  it("sexta à tarde vai para segunda", () => {
    expect(horario(encaixar(120, [], m("2026-12-11T16:00")))).toEqual(["2026-12-14T08:00", "10:00"]);
  });
  it("sábado começa na segunda às 8h", () => {
    expect(horario(encaixar(30, [], m("2026-12-12T10:00")))).toEqual(["2026-12-14T08:00", "08:30"]);
  });
  it("16h50 arredonda para 17h e vai para o dia seguinte", () => {
    expect(horario(encaixar(15, [], m("2026-12-10T16:50")))).toEqual(["2026-12-11T08:00", "08:15"]);
  });
  it("arredonda para cima em 15 minutos", () => {
    expect(horario(encaixar(15, [], m("2026-12-10T09:01")))).toEqual(["2026-12-10T09:15", "09:30"]);
  });
  it("exatamente 4 h respeita o almoço", () => {
    expect(horario(encaixar(240, [], m("2026-12-11T07:00")))).toEqual(["2026-12-11T08:00", "12:00"]);
    expect(horario(encaixar(240, [], m("2026-12-11T09:00")))).toEqual(["2026-12-11T13:00", "17:00"]);
  });
  it("mais de 4 h só começa às 8h e passa pelo almoço", () => {
    expect(horario(encaixar(241, [], m("2026-12-11T08:00")))).toEqual(["2026-12-11T08:00", "12:01"]);
    expect(horario(encaixar(300, [iv("2026-12-11T08:00", "2026-12-11T09:00")], m("2026-12-11T07:00")))).toEqual(["2026-12-14T08:00", "13:00"]);
  });
  it("exatamente 9 h cabe; mais que isso pede para dividir", () => {
    expect(horario(encaixar(540, [], AGORA))).toEqual(["2026-12-11T08:00", "17:00"]);
    expect(encaixar(541, [], AGORA)).toEqual({ situacao: "dividir" });
  });
  it("bloqueios sobrepostos", () => {
    const ocup = [iv("2026-12-11T13:00", "2026-12-11T14:00"), iv("2026-12-11T13:30", "2026-12-11T15:00")];
    expect(horario(encaixar(60, ocup, m("2026-12-11T13:00")))).toEqual(["2026-12-11T15:00", "16:00"]);
  });
  it("bloqueio que atravessa o almoço", () => {
    const ocup = [iv("2026-12-11T11:00", "2026-12-11T14:00")];
    expect(horario(encaixar(180, ocup, m("2026-12-11T08:00")))).toEqual(["2026-12-11T08:00", "11:00"]);
    expect(horario(encaixar(150, ocup, m("2026-12-11T10:00")))).toEqual(["2026-12-11T14:00", "16:30"]);
  });
  it("sem espaço em 30 dias", () => {
    expect(encaixar(60, [iv("2026-12-10T00:00", "2027-02-01T00:00")], AGORA)).toEqual({ situacao: "sem_espaco" });
  });
});

describe("conferir hora dita (R11)", () => {
  it("A5 segunda às 14h: livre", () => {
    expect(conferir(m("2026-12-14T14:00"), 60, OCUPADOS, AGORA)).toEqual({ situacao: "ok" });
  });
  it("A6 hoje às 14h: conflito, com quem", () => {
    expect(conferir(m("2026-12-10T14:00"), 60, OCUPADOS, AGORA)).toEqual({ situacao: "conflito", com: [OCUPADOS[1]] });
  });
  it.each([
    ["antes das 8h", "2026-12-11T07:30", 60],
    ["passa das 17h", "2026-12-11T16:30", 60],
    ["atravessa o almoço", "2026-12-11T11:30", 60],
    ["sábado", "2026-12-12T09:00", 60],
    ["já passou", "2026-12-10T09:00", 30],
  ])("fora da jornada: %s", (_, inicio, dur) => {
    expect(conferir(m(inicio), dur, [], AGORA)).toEqual({ situacao: "fora_da_jornada" });
  });
  it("tarefa longa pode passar pelo almoço; mais de 9 h pede para dividir", () => {
    expect(conferir(m("2026-12-11T08:00"), 300, [], AGORA)).toEqual({ situacao: "ok" });
    expect(conferir(m("2026-12-11T08:00"), 600, [], AGORA)).toEqual({ situacao: "dividir" });
  });
  it("encostar no fim de outra não é conflito", () => {
    expect(conferir(m("2026-12-10T15:15"), 30, OCUPADOS, AGORA)).toEqual({ situacao: "ok" });
  });
});

describe("horarioReal (R25)", () => {
  const h = (agora: string, tempo: number, fims: string[] = []) => {
    const r = horarioReal(m(agora), tempo, fims.map(m));
    return [paraIso(r.inicio).slice(11, 16), paraIso(r.fim).slice(11, 16)];
  };
  it("fim arredondado para os próximos 10 min; início pelo tempo real", () => expect(h("2026-12-10T08:55", 20)).toEqual(["08:40", "09:00"]));
  it("não começa antes do fim (arredondado) da última concluída", () => expect(h("2026-12-10T08:55", 20, ["2026-12-10T08:45"])).toEqual(["08:50", "09:00"]));
  it("concluída antiga não pesa; a que acaba junto ou depois é ignorada", () => {
    expect(h("2026-12-10T08:55", 20, ["2026-12-10T08:10"])).toEqual(["08:40", "09:00"]);
    expect(h("2026-12-10T08:55", 20, ["2026-12-10T09:00", "2026-12-10T11:00"])).toEqual(["08:40", "09:00"]);
  });
});
