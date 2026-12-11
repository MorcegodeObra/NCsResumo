// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { Sugestoes as TSugestoes } from "@/compartilhado/agenda/tipos";
import { fetchAgenda } from "@/front/testes/agenda";
import Sugestoes from "./Sugestoes";

const NC = { texto: "Verificar NCs do Bloco 3 · 3º PAV. (Alvenaria)", prazo: "2026-12-15", ligacao: { codigos: ["100001"] } };
const FVS = { texto: "FVS de Radier no Bloco 1, Radier", prazo: null, ligacao: { celula: { bloco: 1, pavimento: "Radier", servico: "Radier" } } };
const LISTA: TSugestoes = { ncs: [NC], fvs: [FVS] };

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-10T10:30:00-03:00"));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  localStorage.clear();
});

it("R6: NCs e Fazer FVS, com o prazo; Agendar entrega a sugestão", async () => {
  fetchAgenda(() => [], undefined, LISTA);
  const aoAgendar = vi.fn();
  render(<Sugestoes versao={0} aoAgendar={aoAgendar} />);
  const ncs = await screen.findByRole("region", { name: "NCs" });
  expect(within(ncs).getByText(NC.texto)).toBeTruthy();
  expect(within(ncs).getByText("Prazo 15/12/2026")).toBeTruthy();
  const fvs = screen.getByRole("region", { name: "Fazer FVS" });
  fireEvent.click(within(fvs).getByRole("button", { name: `Agendar: ${FVS.texto}` }));
  expect(aoAgendar).toHaveBeenCalledWith(FVS);
});

it("R8: Agora não esconde até o dia seguinte, só neste aparelho", async () => {
  fetchAgenda(() => [], undefined, LISTA);
  const { unmount } = render(<Sugestoes versao={0} aoAgendar={() => {}} />);
  fireEvent.click(await screen.findByRole("button", { name: `Agora não: ${NC.texto}` }));
  expect(screen.queryByText(NC.texto)).toBeNull();
  unmount();
  render(<Sugestoes versao={0} aoAgendar={() => {}} />);
  await screen.findByText(FVS.texto);
  expect(screen.queryByText(NC.texto)).toBeNull();
  cleanup();
  vi.setSystemTime(new Date("2026-12-11T08:00:00-03:00"));
  render(<Sugestoes versao={0} aoAgendar={() => {}} />);
  expect(await screen.findByText(NC.texto)).toBeTruthy();
});

it("sem sugestões, diz que não há nada", async () => {
  fetchAgenda(() => []);
  render(<Sugestoes versao={0} aoAgendar={() => {}} />);
  expect(await screen.findByText("Nada a sugerir agora.")).toBeTruthy();
});
