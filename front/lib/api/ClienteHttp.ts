// Base dos clientes da API (contracts/api.md): fetch em JSON, erro com a mensagem do servidor e aviso de sessão expirada.

export class ErroApi extends Error {
  constructor(
    public status: number,
    mensagem: string,
  ) {
    super(mensagem);
  }
}

export const json = (metodo: string, corpo?: unknown): RequestInit => ({
  method: metodo,
  body: corpo === undefined ? undefined : JSON.stringify(corpo),
});

export class ClienteHttp {
  private aoExpirar: (() => void) | null = null;

  /** A página registra aqui o que fazer quando uma chamada autenticada recebe 401. */
  quandoSessaoExpirar(fn: (() => void) | null): void {
    this.aoExpirar = fn;
  }

  /** `login`: o 401 é a resposta esperada (senha errada, sem sessão), não uma sessão que expirou. */
  async chamar<T>(url: string, init: RequestInit & { login?: boolean } = {}): Promise<T> {
    const { login, ...resto } = init;
    const r = await fetch(url, { ...resto, headers: { "content-type": "application/json", ...(resto.headers as object) } });
    const corpo = await r.json().catch(() => null);
    if (!r.ok) {
      if (r.status === 401 && !login) this.aoExpirar?.();
      throw new ErroApi(r.status, corpo?.erro ?? `Erro ${r.status} no servidor.`);
    }
    return corpo as T;
  }
}
