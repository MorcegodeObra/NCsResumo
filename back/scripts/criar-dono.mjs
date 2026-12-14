// Cria o primeiro dono, ou redefine a senha de um dono (specs/011 R3). Rode num terminal, fora do Claude:
//   node --env-file=.env back/scripts/criar-dono.mjs                 → pede nome, e-mail e senha
//   node --env-file=.env back/scripts/criar-dono.mjs --trocar-senha  → pede o e-mail de um dono e a senha nova
import postgres from "postgres";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { gerarHash, senhaValida } from "../dominio/senha.ts";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Defina DATABASE_URL (ex.: node --env-file=.env back/scripts/criar-dono.mjs).");
  process.exit(1);
}
const trocar = process.argv.includes("--trocar-senha");
let mudo = false;
// Sem eco enquanto a senha é digitada: a saída do readline passa por aqui e é descartada quando mudo
const saida = new Writable({ write: (c, _e, feito) => (mudo || process.stdout.write(c), feito()) });
const rl = createInterface({ input: process.stdin, output: saida, terminal: true });
const perguntar = async (texto, segredo = false) => {
  const resposta = rl.question(texto); // o readline escreve a pergunta já aqui; só depois emudece
  mudo = segredo;
  const r = await resposta;
  mudo = false;
  if (segredo) process.stdout.write("\n");
  return r.trim();
};

const sql = postgres(url, { max: 1 });
try {
  const nome = trocar ? "" : (await perguntar("Nome: ")).replace(/\s+/g, " ");
  const email = (await perguntar("E-mail: ")).toLowerCase();
  const senha = await perguntar("Senha (mínimo 8, não aparece): ", true);
  if (senha !== (await perguntar("Repita a senha: ", true))) throw new Error("As senhas não são iguais.");
  if (!senhaValida(senha)) throw new Error("A senha precisa ter de 8 a 200 caracteres.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("E-mail inválido.");
  const hash = await gerarHash(senha);
  if (trocar) {
    const r = await sql`UPDATE pessoas SET senha_hash = ${hash}, versao_sessao = versao_sessao + 1, ativa = true
                        WHERE email = ${email} AND papel = 'dono' RETURNING nome`;
    if (!r.length) throw new Error("Não há dono com esse e-mail.");
    console.log(`Senha de ${r[0].nome} redefinida.`);
  } else {
    if (!nome || nome.length > 60) throw new Error("Informe um nome de até 60 caracteres.");
    // Dono é um só (pedido em 14/12/2026); coordenadores e colaboradores são cadastrados no site
    const [dono] = await sql`SELECT email FROM pessoas WHERE papel = 'dono' LIMIT 1`;
    if (dono) throw new Error(`Já existe um dono (${dono.email}). Para trocar a senha dele, use --trocar-senha.`);
    const r = await sql`INSERT INTO pessoas (nome, email, papel, senha_hash) VALUES (${nome}, ${email}, 'dono', ${hash})
                        ON CONFLICT (email) DO NOTHING RETURNING id`;
    if (!r.length) throw new Error("Já existe alguém com esse e-mail. Para trocar a senha, use --trocar-senha.");
    console.log(`Dono ${nome} criado. Entre no site com ${email}.`);
  }
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  rl.close();
  await sql.end();
}
