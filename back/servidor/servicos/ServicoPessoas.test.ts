import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { bancoDeTeste } from "@/back/testes/banco";
import { ErroHttp } from "../http";
import { ServicoPessoas } from "./ServicoPessoas";

let banco: Awaited<ReturnType<typeof bancoDeTeste>>;
let s: ServicoPessoas;
beforeEach(async () => {
  banco = await bancoDeTeste();
  s = new ServicoPessoas(banco);
});
afterEach(() => banco.fechar());

const erro = async (p: Promise<unknown>) => {
  try {
    await p;
  } catch (e) {
    if (e instanceof ErroHttp) return [e.status, e.message];
    throw e;
  }
  return [200, ""];
};
const INCORRETOS = [401, "E-mail ou senha incorretos."];
const ABAIXO = [403, "Você só pode cadastrar ou mudar quem fica abaixo de você."];
const DONO = { id: 1, nome: "Dono", papel: "dono" as const };

describe("ServicoPessoas (specs/011)", () => {
  it("cadastra com e-mail em minúsculas e entra; nunca devolve o hash (R2, E1)", async () => {
    const p = await s.cadastrar(DONO, { nome: " Ana  Souza ", email: " Ana@Exemplo.TEST ", papel: "equipe", senha: "senha-da-ana" });
    expect(p).toEqual({ id: p.id, nome: "Ana Souza", email: "ana@exemplo.test", papel: "equipe", ativa: true });
    const r = await s.entrar("ANA@exemplo.test", "senha-da-ana");
    expect(r.quem).toEqual({ id: p.id, nome: "Ana Souza", papel: "equipe" });
    expect(await s.daSessao(r.sessao)).toEqual(r.quem);
    expect(JSON.stringify(await s.listar())).not.toContain("scrypt");
  });

  it("entrar vai ao banco só duas vezes, certo ou errado (cada ida ao Neon pesa no login)", async () => {
    await s.cadastrar(DONO, { nome: "Ana", email: "ana@exemplo.test", papel: "equipe", senha: "senha-da-ana" });
    const original = banco.consulta.bind(banco);
    let idas = 0;
    banco.consulta = ((...a: Parameters<typeof original>) => (idas++, original(...a))) as typeof banco.consulta;
    await s.entrar("ana@exemplo.test", "senha-da-ana");
    expect(idas).toBe(2);
    idas = 0;
    await erro(s.entrar("ana@exemplo.test", "errada!!"));
    expect(idas).toBe(2);
  });

  it("e-mail repetido: 409; dados inválidos: 400", async () => {
    await s.cadastrar(DONO, { nome: "Ana", email: "ana@exemplo.test", papel: "equipe", senha: "12345678" });
    expect((await erro(s.cadastrar(DONO, { nome: "Outra", email: "ANA@exemplo.test", papel: "equipe", senha: "12345678" })))[0]).toBe(409);
    expect((await erro(s.cadastrar(DONO, { nome: "", email: "x@exemplo.test", papel: "equipe", senha: "12345678" })))[0]).toBe(400);
    expect((await erro(s.cadastrar(DONO, { nome: "X", email: "sem-arroba", papel: "equipe", senha: "12345678" })))[0]).toBe(400);
    expect((await erro(s.cadastrar(DONO, { nome: "X", email: "x@exemplo.test", papel: "chefe", senha: "12345678" })))[0]).toBe(400);
    expect((await erro(s.cadastrar(DONO, { nome: "X", email: "x@exemplo.test", papel: "equipe", senha: "curta" })))[0]).toBe(400);
  });

  it("e-mail inexistente e senha errada: a mesma mensagem (R7, E2)", async () => {
    await s.cadastrar(DONO, { nome: "Ana", email: "ana@exemplo.test", papel: "equipe", senha: "senha-da-ana" });
    expect(await erro(s.entrar("ana@exemplo.test", "errada!!"))).toEqual(INCORRETOS);
    expect(await erro(s.entrar("ninguem@exemplo.test", "errada!!"))).toEqual(INCORRETOS);
    expect(await erro(s.entrar(undefined, undefined))).toEqual(INCORRETOS);
  });

  it("5 erros em 15 min bloqueiam até a senha certa; depois de 15 min libera (R8, E3)", async () => {
    await s.cadastrar(DONO, { nome: "Ana", email: "ana@exemplo.test", papel: "equipe", senha: "senha-da-ana" });
    for (let i = 0; i < 5; i++) await erro(s.entrar("ana@exemplo.test", "errada!!"));
    expect(await erro(s.entrar("ana@exemplo.test", "senha-da-ana"))).toEqual([429, "Muitas tentativas. Espere alguns minutos."]);
    await banco.consulta("UPDATE login_tentativas SET em = now() - interval '16 minutes'");
    expect((await s.entrar("ana@exemplo.test", "senha-da-ana")).quem.nome).toBe("Ana");
    expect(await banco.consulta("SELECT * FROM login_tentativas")).toEqual([]);
  });

  it("desativar, mudar o papel ou redefinir a senha derrubam a sessão (R9, E5)", async () => {
    const ana = await s.cadastrar(DONO, { nome: "Ana", email: "ana@exemplo.test", papel: "equipe", senha: "senha-da-ana" });
    for (const mudanca of [{ ativa: false }, { papel: "coordenador" }, { senha: "senha-nova-1" }]) {
      const { sessao } = await s.entrar("ana@exemplo.test", "senha-da-ana");
      await s.mudar(DONO, ana.id, mudanca);
      expect(await s.daSessao(sessao)).toBeNull();
      await s.mudar(DONO, ana.id, { ativa: true, papel: "equipe", senha: "senha-da-ana" });
    }
    await s.mudar(DONO, ana.id, { ativa: false });
    expect(await erro(s.entrar("ana@exemplo.test", "senha-da-ana"))).toEqual(INCORRETOS);
  });

  it("cada um só cadastra e muda quem fica abaixo; o dono é um só e não mexe em si (E7, pedido em 14/12/2026)", async () => {
    const coord = await s.cadastrar(DONO, { nome: "Caio", email: "caio@exemplo.test", papel: "coordenador", senha: "senha-do-caio" });
    const outro = await s.cadastrar(DONO, { nome: "Davi", email: "davi@exemplo.test", papel: "coordenador", senha: "senha-do-davi" });
    const ana = await s.cadastrar(DONO, { nome: "Ana", email: "ana@exemplo.test", papel: "equipe", senha: "senha-da-ana" });
    const caio = { id: coord.id, nome: "Caio", papel: "coordenador" as const };
    const bia = await s.cadastrar(caio, { nome: "Bia", email: "bia@exemplo.test", papel: "equipe", senha: "senha-da-bia" });
    expect((await s.mudar(caio, bia.id, { ativa: false })).ativa).toBe(false);
    expect((await s.mudar(caio, ana.id, { senha: "senha-nova-1" })).nome).toBe("Ana");
    expect(await erro(s.cadastrar(caio, { nome: "X", email: "x@exemplo.test", papel: "coordenador", senha: "12345678" }))).toEqual(ABAIXO);
    expect(await erro(s.mudar(caio, ana.id, { papel: "coordenador" }))).toEqual(ABAIXO);
    expect(await erro(s.mudar(caio, outro.id, { ativa: false }))).toEqual(ABAIXO);
    expect(await erro(s.mudar(caio, coord.id, { ativa: false }))).toEqual(ABAIXO);
    expect(await erro(s.cadastrar(DONO, { nome: "X", email: "x@exemplo.test", papel: "dono", senha: "12345678" }))).toEqual(ABAIXO);
    expect(await erro(s.mudar(DONO, ana.id, { papel: "dono" }))).toEqual(ABAIXO);
    const [dono] = await banco.consulta<{ id: number }>(
      "INSERT INTO pessoas (nome, email, papel, senha_hash) VALUES ('Dono', 'dono@exemplo.test', 'dono', 'x') RETURNING id::int AS id");
    expect(await erro(s.mudar({ ...DONO, id: dono.id }, dono.id, { ativa: false }))).toEqual(ABAIXO);
    expect((await erro(s.mudar(DONO, 999, { nome: "X" })))[0]).toBe(404);
  });

  it("trocar a própria senha exige a atual e renova a sessão (R10)", async () => {
    await s.cadastrar(DONO, { nome: "Ana", email: "ana@exemplo.test", papel: "equipe", senha: "senha-da-ana" });
    const { quem, sessao } = await s.entrar("ana@exemplo.test", "senha-da-ana");
    expect(await erro(s.trocarSenha(quem, "errada!!", "senha-nova-1"))).toEqual([400, "A senha atual não confere."]);
    expect((await erro(s.trocarSenha(quem, "senha-da-ana", "curta")))[0]).toBe(400);
    const nova = await s.trocarSenha(quem, "senha-da-ana", "senha-nova-1");
    expect(await s.daSessao(sessao)).toBeNull();
    expect(await s.daSessao(nova)).toEqual(quem);
    expect((await s.entrar("ana@exemplo.test", "senha-nova-1")).quem.id).toBe(quem.id);
  });
});
