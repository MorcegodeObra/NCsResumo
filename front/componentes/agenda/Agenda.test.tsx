// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { SessaoTeste } from "@/front/testes/sessao";
import { fetchAgenda, tarefa } from "@/front/testes/agenda";
import { linkAgendar } from "@/front/lib/agenda";
import Agenda from "./Agenda";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-10T10:30:00-03:00"));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "/");
});

it("A11: a equipe só vê o aviso e nada é pedido ao servidor", () => {
  const f = fetchAgenda(() => []);
  render(<SessaoTeste papel="equipe"><Agenda /></SessaoTeste>);
  expect(screen.getByText("Só o dono vê esta página.")).toBeTruthy();
  expect(f).not.toHaveBeenCalled();
});

it("dono: lançar em cima, Hoje aberto e Planejar a um toque", async () => {
  fetchAgenda((de) => (de === "2026-12-10" ? [tarefa({ titulo: "Hoje" })] : de === "2026-12-11" ? [tarefa({ titulo: "Amanhã", inicio: "2026-12-11T09:00:00-03:00" })] : []));
  render(<SessaoTeste papel="dono"><Agenda /></SessaoTeste>);
  expect(screen.getByLabelText("O que precisa fazer?")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Hoje" }).getAttribute("aria-pressed")).toBe("true");
  expect(await screen.findByRole("heading", { name: "Hoje", level: 3 })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Planejar" }));
  expect(screen.getByRole("button", { name: "Planejar" }).getAttribute("aria-pressed")).toBe("true");
  expect(await screen.findByRole("heading", { name: "Amanhã" })).toBeTruthy();
});

const NC = { texto: "Verificar NCs do Bloco 3 · 3º PAV. (Alvenaria)", prazo: "2026-12-11", ligacao: { codigos: ["100001"] } };

it("specs/010 R7: Agendar preenche o lançamento; lança com a ligação e avisa se passa do prazo", async () => {
  const f = fetchAgenda(() => [], undefined, { ncs: [NC], fvs: [] }, () => ({ situacao: "criada", tarefa: tarefa({ titulo: NC.texto, base: "fiscalizacoes", inicio: "2026-12-14T08:00:00-03:00", fim: "2026-12-14T08:45:00-03:00" }) }));
  render(<SessaoTeste papel="dono"><Agenda /></SessaoTeste>);
  fireEvent.click(await screen.findByRole("button", { name: `Agendar: ${NC.texto}` }));
  const campo = screen.getByLabelText("O que precisa fazer?") as HTMLInputElement;
  expect(campo.value).toBe(NC.texto);
  fireEvent.change(campo, { target: { value: `${NC.texto} segunda` } }); // dá para completar o texto
  fireEvent.click(screen.getByRole("button", { name: "Lançar" }));
  expect(await screen.findByText("Passa do prazo (11/12/2026).")).toBeTruthy();
  const post = f.mock.calls.find(([, i]) => (i as RequestInit)?.method === "POST")!;
  expect(JSON.parse(String((post[1] as RequestInit).body))).toMatchObject({ texto: `${NC.texto} segunda`, base: "fiscalizacoes", ligacao: NC.ligacao });
});

it("specs/010 R9: o link de Agendar da ficha ou da célula abre a agenda já preenchida", async () => {
  fetchAgenda(() => []);
  window.history.replaceState(null, "", linkAgendar(NC));
  render(<SessaoTeste papel="dono"><Agenda /></SessaoTeste>);
  expect(await screen.findByDisplayValue(NC.texto)).toBeTruthy();
});
