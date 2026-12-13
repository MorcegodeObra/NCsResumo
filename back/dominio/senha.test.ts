import { describe, expect, it } from "vitest";
import { conferirSenha, gerarHash, HASH_FALSO, senhaValida } from "./senha";

describe("hash da senha (specs/011 R6)", () => {
  it("a senha certa confere e a errada não", async () => {
    const h = await gerarHash("cavalo-azul-42");
    expect(h).toMatch(/^scrypt\$16384\$[\w-]+\$[\w-]+$/);
    expect(await conferirSenha("cavalo-azul-42", h)).toBe(true);
    expect(await conferirSenha("cavalo-azul-43", h)).toBe(false);
  });
  it("dois hashes da mesma senha saem diferentes (sal)", async () => {
    expect(await gerarHash("mesma-senha")).not.toBe(await gerarHash("mesma-senha"));
  });
  it("hash malformado ou o falso nunca conferem", async () => {
    for (const h of ["", "lixo", "scrypt$1$a$b", "bcrypt$16384$a$b", HASH_FALSO]) expect(await conferirSenha("qualquer", h)).toBe(false);
  });
  it("senha válida: 8 a 200 caracteres", () => {
    expect(senhaValida("1234567")).toBe(false);
    expect(senhaValida("12345678")).toBe(true);
    expect(senhaValida("x".repeat(201))).toBe(false);
    expect(senhaValida(12345678)).toBe(false);
  });
});
