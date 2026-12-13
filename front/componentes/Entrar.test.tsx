// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import Entrar from "./Entrar";

const resposta = (status: number, corpo: unknown) => new Response(JSON.stringify(corpo), { status });
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const preencher = (email: string, senha: string) => {
  fireEvent.change(screen.getByLabelText("E-mail"), { target: { value: email } });
  fireEvent.change(screen.getByLabelText("Senha"), { target: { value: senha } });
  fireEvent.click(screen.getByRole("button", { name: "Entrar" }));
};

describe("<Entrar/> (specs/011)", () => {
  it("tem e-mail e senha com rótulo, e não pede mais o nome", () => {
    render(<Entrar onEntrou={() => {}} />);
    expect(screen.getByLabelText("E-mail")).toHaveProperty("type", "email");
    expect(screen.getByLabelText("Senha")).toHaveProperty("type", "password");
    expect(screen.queryByLabelText("Seu nome")).toBeNull();
  });

  it("e-mail e senha certos: avisa nome e papel", async () => {
    const f = vi.fn().mockResolvedValue(resposta(200, { nome: "Ana", papel: "equipe" }));
    vi.stubGlobal("fetch", f);
    const onEntrou = vi.fn();
    render(<Entrar onEntrou={onEntrou} />);
    preencher(" ana@exemplo.test ", "senha-da-ana");
    await waitFor(() => expect(onEntrou).toHaveBeenCalledWith({ nome: "Ana", papel: "equipe" }));
    expect(JSON.parse(f.mock.calls[0][1].body)).toEqual({ email: "ana@exemplo.test", senha: "senha-da-ana" });
  });

  it("errado: mostra a mensagem do servidor e não entra", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(resposta(401, { erro: "E-mail ou senha incorretos." })));
    const onEntrou = vi.fn();
    render(<Entrar onEntrou={onEntrou} />);
    preencher("ana@exemplo.test", "errada!!");
    expect((await screen.findByRole("alert")).textContent).toBe("E-mail ou senha incorretos.");
    expect(onEntrou).not.toHaveBeenCalled();
  });
});
