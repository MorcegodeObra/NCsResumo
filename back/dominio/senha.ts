// Senha guardada só de forma irreversível (specs/011 R6, research.md "Hash da senha").
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const N = 16384;
const TAMANHO = 64;

const derivar = (senha: string, sal: Buffer, n: number) =>
  new Promise<Buffer>((ok, falha) => scrypt(senha, sal, TAMANHO, { N: n, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (e, k) => (e ? falha(e) : ok(k))));

/** "scrypt$N$sal$hash", em base64url. */
export async function gerarHash(senha: string): Promise<string> {
  const sal = randomBytes(16);
  return `scrypt$${N}$${sal.toString("base64url")}$${(await derivar(senha, sal, N)).toString("base64url")}`;
}

/** Hash bem formado que nenhuma senha confere: o login com e-mail inexistente custa o mesmo (R7). */
export const HASH_FALSO = `scrypt$${N}$${Buffer.alloc(16).toString("base64url")}$${Buffer.alloc(TAMANHO).toString("base64url")}`;

export async function conferirSenha(senha: string, hash: string): Promise<boolean> {
  const [tipo, n, sal, esperado] = hash.split("$");
  if (tipo !== "scrypt" || Number(n) !== N || !sal || !esperado) return false;
  const alvo = Buffer.from(esperado, "base64url");
  if (alvo.length !== TAMANHO) return false;
  const obtido = await derivar(senha, Buffer.from(sal, "base64url"), N);
  return timingSafeEqual(obtido, alvo) && hash !== HASH_FALSO;
}

export const senhaValida = (v: unknown): v is string => typeof v === "string" && v.length >= 8 && v.length <= 200;
