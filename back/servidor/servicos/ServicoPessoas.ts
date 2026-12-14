import "server-only";
import type { Papel } from "@/compartilhado/dominio/tipos";
import { alcanca, NIVEL } from "@/compartilhado/dominio/papeis";
import { conferirSenha, gerarHash, HASH_FALSO, senhaValida } from "@/back/dominio/senha";
import type { Banco } from "../banco";
import { ErroHttp } from "../http";
import type { Quem, Sessao } from "../sessao";

export interface Pessoa {
  id: number;
  nome: string;
  email: string;
  papel: Papel;
  ativa: boolean;
}
export interface MudancaPessoa {
  nome?: unknown;
  papel?: unknown;
  ativa?: unknown;
  senha?: unknown;
}

const LIMITE_TENTATIVAS = 5;
const JANELA = "15 minutes";
const COLUNAS = `id::int AS id, nome, email, papel, ativa`;
const ABAIXO = () => new ErroHttp(403, "Você só pode cadastrar ou mudar quem fica abaixo de você.");
const INCORRETOS = () => new ErroHttp(401, "E-mail ou senha incorretos.");

const normalizarEmail = (v: unknown) => (typeof v === "string" ? v.trim().toLowerCase() : "");
function nome(v: unknown): string {
  const s = typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "";
  if (!s || s.length > 60) throw new ErroHttp(400, "Informe um nome de até 60 caracteres.");
  return s;
}
function email(v: unknown): string {
  const s = normalizarEmail(v);
  if (s.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) throw new ErroHttp(400, "E-mail inválido.");
  return s;
}
function papel(v: unknown): Papel {
  if (typeof v !== "string" || !(v in NIVEL)) throw new ErroHttp(400, "Papel inválido.");
  return v as Papel;
}
function senha(v: unknown): string {
  if (!senhaValida(v)) throw new ErroHttp(400, "A senha precisa ter de 8 a 200 caracteres.");
  return v;
}

/** Quem entra no site (specs/011, Princípio V h). Só a sessão e o dono mexem aqui. */
export class ServicoPessoas {
  constructor(private readonly banco: Banco) {}

  /** Mesma resposta e mesmo custo para e-mail inexistente, desativado ou senha errada (R7); bloqueia o excesso (R8). */
  async entrar(emailInformado: unknown, senhaInformada: unknown): Promise<{ quem: Quem; sessao: Sessao }> {
    const e = normalizarEmail(emailInformado).slice(0, 120);
    // Duas idas ao banco: uma lê tentativas e pessoa juntas, outra registra o resultado e limpa o que passou de 1 dia
    const [{ n, ...p }] = await this.banco.consulta<{ n: number } & Partial<Pessoa & { senha_hash: string; versao: number }>>(
      `SELECT t.n, p.id::int AS id, p.nome, p.papel, p.ativa, p.senha_hash, p.versao_sessao AS versao
       FROM (SELECT count(*)::int AS n FROM login_tentativas WHERE email = $1 AND em > now() - interval '${JANELA}') t
       LEFT JOIN pessoas p ON p.email = $1`, [e]);
    if (n >= LIMITE_TENTATIVAS) throw new ErroHttp(429, "Muitas tentativas. Espere alguns minutos.");
    const confere = await conferirSenha(typeof senhaInformada === "string" ? senhaInformada.slice(0, 200) : "", p.senha_hash ?? HASH_FALSO);
    if (p.id == null || !p.ativa || !confere) {
      await this.banco.consulta(`WITH velhas AS (DELETE FROM login_tentativas WHERE em < now() - interval '1 day')
        INSERT INTO login_tentativas (email) VALUES ($1)`, [e]);
      throw INCORRETOS();
    }
    await this.banco.consulta("DELETE FROM login_tentativas WHERE email = $1 OR em < now() - interval '1 day'", [e]);
    return { quem: { id: p.id, nome: p.nome!, papel: p.papel! }, sessao: { id: p.id, versao: p.versao! } };
  }

  /** A pessoa do cookie, se continua ativa e na mesma versão (R9). */
  async daSessao(s: Sessao): Promise<Quem | null> {
    const [p] = await this.banco.consulta<Quem>(
      "SELECT id::int AS id, nome, papel FROM pessoas WHERE id = $1 AND ativa AND versao_sessao = $2", [s.id, s.versao]);
    return p ?? null;
  }

  listar(): Promise<Pessoa[]> {
    return this.banco.consulta<Pessoa>(`SELECT ${COLUNAS} FROM pessoas ORDER BY ativa DESC, nome`);
  }

  /** Só com papel abaixo do de quem cadastra: o dono é um só e vem do script criar-dono. */
  async cadastrar(eu: Quem, d: { nome: unknown; email: unknown; papel: unknown; senha: unknown }): Promise<Pessoa> {
    const valores = [nome(d.nome), email(d.email), papel(d.papel), await gerarHash(senha(d.senha))];
    if (!alcanca(eu.papel, valores[2] as Papel)) throw ABAIXO();
    const [p] = await this.banco.consulta<Pessoa>(
      `INSERT INTO pessoas (nome, email, papel, senha_hash) VALUES ($1, $2, $3, $4) ON CONFLICT (email) DO NOTHING RETURNING ${COLUNAS}`, valores);
    if (!p) throw new ErroHttp(409, "Já existe alguém com esse e-mail.");
    return p;
  }

  /** Só em quem fica abaixo, e para um papel abaixo do seu (R4). Desativar, mudar o papel ou a senha sobem a versão e derrubam a sessão da pessoa. */
  async mudar(eu: Quem, id: number, m: MudancaPessoa): Promise<Pessoa> {
    const novoNome = m.nome === undefined ? null : nome(m.nome);
    const novoPapel = m.papel === undefined ? null : papel(m.papel);
    if (m.ativa !== undefined && typeof m.ativa !== "boolean") throw new ErroHttp(400, "Situação inválida.");
    const ativa = m.ativa === undefined ? null : (m.ativa as boolean);
    const hash = m.senha === undefined ? null : await gerarHash(senha(m.senha));
    const [alvo] = await this.banco.consulta<{ papel: Papel }>("SELECT papel FROM pessoas WHERE id = $1", [id]);
    if (!alvo) throw new ErroHttp(404, "Pessoa não encontrada.");
    if (!alcanca(eu.papel, alvo.papel) || (novoPapel && !alcanca(eu.papel, novoPapel))) throw ABAIXO();
    const [p] = await this.banco.consulta<Pessoa>(
      `UPDATE pessoas SET
         versao_sessao = versao_sessao + CASE WHEN ($3::text IS NOT NULL AND $3 <> papel) OR ($4::boolean IS NOT NULL AND $4 <> ativa)
                                               OR $5::text IS NOT NULL THEN 1 ELSE 0 END,
         nome = coalesce($2, nome), papel = coalesce($3, papel), ativa = coalesce($4, ativa), senha_hash = coalesce($5, senha_hash)
       WHERE id = $1 RETURNING ${COLUNAS}`,
      [id, novoNome, novoPapel, ativa, hash],
    );
    if (!p) throw new ErroHttp(404, "Pessoa não encontrada.");
    return p;
  }

  /** A própria pessoa troca a senha; a sessão nova vale e as outras caem (R10). */
  async trocarSenha(eu: Quem, atual: unknown, nova: unknown): Promise<Sessao> {
    const hashNovo = await gerarHash(senha(nova));
    const [p] = await this.banco.consulta<{ senha_hash: string }>("SELECT senha_hash FROM pessoas WHERE id = $1", [eu.id]);
    if (!p || !(await conferirSenha(typeof atual === "string" ? atual.slice(0, 200) : "", p.senha_hash)))
      throw new ErroHttp(400, "A senha atual não confere.");
    const [r] = await this.banco.consulta<{ versao: number }>(
      "UPDATE pessoas SET senha_hash = $2, versao_sessao = versao_sessao + 1 WHERE id = $1 RETURNING versao_sessao AS versao", [eu.id, hashNovo]);
    return { id: eu.id, versao: r.versao };
  }
}
