import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { bancoDeTeste } from "@/back/testes/banco";
import { lerBackup } from "@/back/dominio/ronda/ler-redis";
import { CELULAS } from "@/compartilhado/obra/catalogo";
import { CELULAS_ANTIGAS } from "@/back/dominio/ronda/catalogoAntigo";
import { migrarRonda } from "./migrarRonda";

const ALV = "Execução de alvenaria - 15cm pavto tipo";
let banco: Awaited<ReturnType<typeof bancoDeTeste>>;
beforeEach(async () => (banco = await bancoDeTeste()));
afterEach(() => banco.fechar());
const ler = (b: Record<string, unknown>) => lerBackup(b, CELULAS_ANTIGAS, CELULAS);
const linhas = () => banco.consulta<any>("SELECT * FROM ronda_celulas");

describe("migrarRonda (R11)", () => {
  it("simula por padrão: mostra o que leu e não grava", async () => {
    const r = await migrarRonda(banco, ler({ [`Bloco 1|2º pav.|${ALV}`]: "2202|19999" }), false);
    expect(r).toEqual({ lidas: 1, padroes: 1223, desconhecidas: [], gravadas: 0 });
    expect(await linhas()).toEqual([]);
  });

  it("--gravar: as 1.008 células do catálogo novo numa transação, com o FVS padrão do site antigo", async () => {
    expect(await migrarRonda(banco, ler({}), true)).toMatchObject({ gravadas: 1008 });
    expect(await linhas()).toHaveLength(1008);
    const fvsOk = ler({}).celulas.filter((c) => c.fvs === 1).length;
    expect(fvsOk).toBeGreaterThan(0);
    expect(await banco.consulta("SELECT 1 FROM ronda_celulas WHERE fvs = 1")).toHaveLength(fvsOk);
    await migrarRonda(banco, ler({ [`Bloco 1|2º pav.|${ALV}`]: "2202|19999" }), true); // repetir atualiza
    const [c] = await banco.consulta<any>(`SELECT obra, fvs, nao_conformes FROM ronda_celulas WHERE bloco = 1 AND servico = 'Alvenaria' AND pavimento = '2º pav.'`);
    expect(c).toEqual({ obra: 2, fvs: 2, nao_conformes: 2 });
  });

  it("recusa com chave desconhecida ou com uso real da Ronda nova", async () => {
    await expect(migrarRonda(banco, ler({ lixo: "210" }), true)).rejects.toThrow(/desconhecida/);
    await banco.consulta("INSERT INTO ronda_eventos (bloco, pavimento, servico, campo, antes, depois, autor) VALUES (1, 'Radier', 'x', 'obra', 0, 1, 'Ana')");
    await expect(migrarRonda(banco, ler({}), true)).rejects.toThrow(/uso real/);
    expect(await linhas()).toEqual([]);
  });

  it("o roteiro roda no Node e só simula sem --gravar, sem precisar do banco", () => {
    const pasta = mkdtempSync(join(tmpdir(), "ronda-"));
    writeFileSync(join(pasta, "backup.json"), JSON.stringify({ lixo: "1" }));
    const saida = execFileSync("node", ["back/scripts/migrar-ronda.mjs", join(pasta, "backup.json")], { encoding: "utf8", env: { PATH: process.env.PATH, NODE_ENV: "test" } });
    expect(saida).toMatch(/Células com valor no backup: 0/);
    expect(saida).toMatch(/Padrões aplicados: 1224/);
    expect(saida).toMatch(/Células no catálogo novo: 1008/);
    expect(saida).toMatch(/Chaves desconhecidas \(1\): lixo/);
    expect(saida).toMatch(/Só simulação/);
  });
});
