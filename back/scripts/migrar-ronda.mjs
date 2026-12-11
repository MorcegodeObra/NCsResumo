// Ronda: backup JSON do Redis do site antigo → Postgres, já no catálogo novo (specs/009 R11).
// Uso: node --env-file=.env back/scripts/migrar-ronda.mjs ronda-backup.json [--gravar]
// Sem --gravar só simula e nem abre o banco.
import { readFileSync } from "node:fs";
import { CELULAS } from "../../compartilhado/obra/catalogo.ts";
import { CELULAS_ANTIGAS } from "../dominio/ronda/catalogoAntigo.ts";
import { lerBackup } from "../dominio/ronda/ler-redis.ts";
import { migrarRonda } from "../servidor/ronda/migrarRonda.ts";

const args = process.argv.slice(2);
const gravar = args.includes("--gravar");
const arquivo = args.find((a) => a !== "--gravar");
if (!arquivo) {
  console.error("Uso: node --env-file=.env back/scripts/migrar-ronda.mjs ronda-backup.json [--gravar]");
  process.exit(1);
}
const lido = lerBackup(JSON.parse(readFileSync(arquivo, "utf8")), CELULAS_ANTIGAS, CELULAS);

let sql;
let banco = null;
if (gravar) {
  if (!process.env.DATABASE_URL) {
    console.error("Defina DATABASE_URL (ex.: node --env-file=.env back/scripts/migrar-ronda.mjs ronda-backup.json --gravar).");
    process.exit(1);
  }
  const { default: postgres } = await import("postgres");
  sql = postgres(process.env.DATABASE_URL, { max: 1 });
  const consultor = (s) => ({ consulta: (texto, params = []) => s.unsafe(texto, params) });
  banco = { ...consultor(sql), transacao: (fn) => sql.begin((tx) => fn(consultor(tx))) };
}
try {
  const r = await migrarRonda(banco, lido, gravar);
  console.log(`Células com valor no backup: ${r.lidas}`);
  console.log(`Padrões aplicados: ${r.padroes}`);
  console.log(`Células no catálogo novo: ${lido.celulas.length}`);
  if (r.desconhecidas.length) console.log(`Chaves desconhecidas (${r.desconhecidas.length}): ${r.desconhecidas.join(", ")}`);
  console.log(gravar ? `Gravadas: ${r.gravadas}` : "Só simulação: nada foi gravado. Rode de novo com --gravar.");
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  await sql?.end();
}
