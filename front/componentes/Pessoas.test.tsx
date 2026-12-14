// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ContextoPapel } from "./Moldura";
import Pessoas from "./Pessoas";
import TrocarSenha from "./TrocarSenha";

const resposta = (status: number, corpo: unknown) => new Response(JSON.stringify(corpo), { status });
const ANA = { id: 2, nome: "Ana", email: "ana@exemplo.test", papel: "equipe", ativa: true };
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("<Pessoas/> (specs/011 R4)", () => {
  it("equipe só vê o aviso e nem chama a API", () => {
    const f = vi.fn();
    vi.stubGlobal("fetch", f);
    render(<Pessoas />);
    expect(screen.getByText("Só o dono e os coordenadores veem esta página.")).toBeTruthy();
    expect(f).not.toHaveBeenCalled();
  });

  it("dono lista, cadastra e desativa", async () => {
    const f = vi.fn()
      .mockResolvedValueOnce(resposta(200, { pessoas: [ANA] }))
      .mockResolvedValueOnce(resposta(200, { pessoa: { ...ANA, id: 3, nome: "Bia" } }))
      .mockResolvedValueOnce(resposta(200, { pessoas: [ANA] }))
      .mockResolvedValueOnce(resposta(200, { pessoa: { ...ANA, ativa: false } }))
      .mockResolvedValue(resposta(200, { pessoas: [{ ...ANA, ativa: false }] }));
    vi.stubGlobal("fetch", f);
    render(<ContextoPapel value="dono"><Pessoas /></ContextoPapel>);
    expect(await screen.findByText("ana@exemplo.test")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Nome"), { target: { value: "Bia" } });
    fireEvent.change(screen.getByLabelText("E-mail"), { target: { value: "bia@exemplo.test" } });
    fireEvent.change(screen.getByLabelText("Senha inicial"), { target: { value: "senha-da-bia" } });
    fireEvent.click(screen.getByRole("button", { name: "Cadastrar" }));
    await screen.findByText("Bia cadastrado(a).");
    expect(JSON.parse(f.mock.calls[1][1].body)).toEqual({ nome: "Bia", email: "bia@exemplo.test", papel: "equipe", senha: "senha-da-bia" });
    fireEvent.click(screen.getByRole("button", { name: "Desativar" }));
    expect(await screen.findByText("Desativada")).toBeTruthy();
    expect([f.mock.calls[3][0], JSON.parse(f.mock.calls[3][1].body)]).toEqual(["/api/pessoas/2", { ativa: false }]);
  });

  it("coordenador só cadastra colaborador e só mexe em quem fica abaixo dele", async () => {
    const CAIO = { id: 4, nome: "Caio", email: "caio@exemplo.test", papel: "coordenador", ativa: true };
    const DONO = { id: 1, nome: "Dono", email: "dono@exemplo.test", papel: "dono", ativa: true };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(resposta(200, { pessoas: [DONO, CAIO, ANA] })));
    render(<ContextoPapel value="coordenador"><Pessoas /></ContextoPapel>);
    await screen.findByText("ana@exemplo.test");
    expect([...(screen.getByLabelText("Papel") as HTMLSelectElement).options].map((o) => o.textContent)).toEqual(["Colaborador"]);
    expect(screen.getAllByRole("button", { name: "Desativar" })).toHaveLength(1);
    expect(screen.queryByLabelText("Papel de Caio")).toBeNull();
    expect(screen.getByText("Coordenador")).toBeTruthy();
  });

  it("dono dá papel de coordenador ou colaborador, nunca de dono", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(resposta(200, { pessoas: [ANA] })));
    render(<ContextoPapel value="dono"><Pessoas /></ContextoPapel>);
    await screen.findByText("ana@exemplo.test");
    for (const rotulo of ["Papel", "Papel de Ana"])
      expect([...(screen.getByLabelText(rotulo) as HTMLSelectElement).options].map((o) => o.textContent)).toEqual(["Colaborador", "Coordenador"]);
  });

  it("mostra o erro do servidor (ex.: mexer em quem não fica abaixo)", async () => {
    vi.stubGlobal("fetch", vi.fn()
      .mockResolvedValueOnce(resposta(200, { pessoas: [ANA] }))
      .mockResolvedValueOnce(resposta(403, { erro: "Você só pode cadastrar ou mudar quem fica abaixo de você." })));
    render(<ContextoPapel value="dono"><Pessoas /></ContextoPapel>);
    fireEvent.click(await screen.findByRole("button", { name: "Desativar" }));
    expect((await screen.findByRole("alert")).textContent).toMatch(/abaixo de você/);
  });
});

describe("<TrocarSenha/> (R10)", () => {
  it("confere a repetição antes de enviar e depois envia a atual e a nova", async () => {
    const f = vi.fn().mockResolvedValue(resposta(200, { ok: true }));
    vi.stubGlobal("fetch", f);
    render(<TrocarSenha aoFechar={() => {}} />);
    fireEvent.change(screen.getByLabelText("Senha atual"), { target: { value: "velha-123" } });
    fireEvent.change(screen.getByLabelText("Senha nova (mínimo 8)"), { target: { value: "nova-1234" } });
    fireEvent.change(screen.getByLabelText("Repita a senha nova"), { target: { value: "outra-123" } });
    fireEvent.click(screen.getByRole("button", { name: "Trocar" }));
    expect((await screen.findByRole("alert")).textContent).toMatch(/não são iguais/);
    expect(f).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText("Repita a senha nova"), { target: { value: "nova-1234" } });
    fireEvent.click(screen.getByRole("button", { name: "Trocar" }));
    await waitFor(() => expect(f).toHaveBeenCalled());
    expect(JSON.parse(f.mock.calls[0][1].body)).toEqual({ atual: "velha-123", nova: "nova-1234" });
    expect(await screen.findByRole("status")).toBeTruthy();
  });
});
