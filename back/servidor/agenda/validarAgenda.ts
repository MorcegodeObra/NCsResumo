// Entrada das rotas da agenda (contracts/api.md): tudo validado e limitado antes de ir ao Notion.
import { RESULTADOS, type BaseAgenda, type Ligacao, type PedidoLancar, type PedidoMudar, type Resultado } from "@/compartilhado/agenda/tipos";
import { noCatalogo } from "@/compartilhado/obra/catalogo";
import { ErroHttp } from "../http";

const invalido = (msg = "Pedido inválido.") => new ErroHttp(400, msg);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Instante com deslocamento ou Z; sem fuso não se sabe a hora da obra.
const INSTANTE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/;

function dia(v: unknown): string {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v) || new Date(`${v}T00:00:00Z`).toISOString().slice(0, 10) !== v)
    throw invalido("Data inválida: use aaaa-mm-dd.");
  return v;
}

/** de e ate (aaaa-mm-dd), com até 31 dias. */
export function intervalo(busca: URLSearchParams): { de: string; ate: string } {
  const de = dia(busca.get("de"));
  const ate = dia(busca.get("ate"));
  const dias = (Date.parse(ate) - Date.parse(de)) / 86_400_000;
  if (dias < 0 || dias > 30) throw invalido("O intervalo deve ter de 1 a 31 dias.");
  return { de, ate };
}

const instante = (v: unknown): string => {
  if (typeof v !== "string" || !INSTANTE.test(v) || Number.isNaN(Date.parse(v))) throw invalido("Horário inválido.");
  return v;
};
const minutos = (v: unknown, min: number): number => {
  if (!Number.isInteger(v) || (v as number) < min || (v as number) > 24 * 60) throw invalido("Duração inválida.");
  return v as number;
};
const base = (v: unknown): BaseAgenda => {
  if (v !== "fiscalizacoes" && v !== "administrativas") throw invalido("Base inválida.");
  return v;
};
const opcional = <T>(v: unknown, f: (v: unknown) => T): T | undefined => (v === undefined || v === null ? undefined : f(v));

export function pedidoLancar(c: any): PedidoLancar {
  if (typeof c?.id !== "string" || !UUID.test(c.id)) throw invalido();
  const texto = typeof c.texto === "string" ? c.texto.replace(/\s+/g, " ").trim() : "";
  if (!texto) throw invalido("Diga o que precisa fazer.");
  if (texto.length > 300) throw invalido("O texto pode ter no máximo 300 caracteres.");
  return {
    id: c.id.toLowerCase(),
    texto,
    inicio: opcional(c.inicio, instante),
    duracao: opcional(c.duracao, (v) => minutos(v, 1)),
    base: opcional(c.base, base),
    confirmarConflito: c.confirmarConflito === true,
    ...(c.ligacao === undefined ? {} : { ligacao: ligacao(c.ligacao) }),
  };
}

/** Célula do catálogo ou códigos de pacote (specs/010); a ligação não muda NC nem Ronda. */
function ligacao(v: any): Ligacao {
  const c = v?.celula;
  if (c !== undefined) {
    const celula = { bloco: c?.bloco, pavimento: c?.pavimento, servico: c?.servico };
    if (!noCatalogo(celula)) throw invalido("Célula da Ronda inválida.");
    return { celula };
  }
  const codigos = v?.codigos;
  if (!Array.isArray(codigos) || !codigos.length || codigos.length > 50 || !codigos.every((x) => typeof x === "string" && /^\d{1,20}$/.test(x)))
    throw invalido("Pacotes da ligação inválidos.");
  return { codigos };
}

export function pedidoMudar(c: any): PedidoMudar {
  switch (c?.acao) {
    case "confirmar":
    case "cancelar":
      return { acao: c.acao };
    case "mover":
      return { acao: "mover", inicio: instante(c.inicio), duracao: minutos(c.duracao, 1), confirmarConflito: c.confirmarConflito === true };
    case "concluir": {
      const resultado = opcional(c.resultado, (v) => {
        if (!RESULTADOS.includes(v as Resultado)) throw invalido("Resultado inválido.");
        return v as Resultado;
      });
      const terminou = opcional(c.terminou, (v) => {
        if (typeof v !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) throw invalido("Hora em que terminou inválida.");
        return v;
      });
      // FVS da célula ligada (specs/010 R10): 1 OK, 2 não conforme, com quem marcou
      if (c.fvs !== undefined && ((c.fvs !== 1 && c.fvs !== 2) || typeof c.autor !== "string" || !c.autor.trim())) throw invalido("FVS inválida.");
      const fvs = c.fvs === undefined ? {} : { fvs: c.fvs as 1 | 2, autor: c.autor.trim().slice(0, 60) };
      return { acao: "concluir", tempoReal: minutos(c.tempoReal, 0), ...(terminou ? { terminou } : {}), resultado, ...fvs };
    }
    default:
      throw invalido();
  }
}

/** Página do Notion vinda da URL; fora do formato, a tarefa não existe. */
export async function paginaDaRota({ params }: { params: Promise<{ pagina: string }> }): Promise<string> {
  const { pagina } = await params;
  if (!/^[\w-]{1,64}$/.test(pagina)) throw new ErroHttp(404, "Tarefa não encontrada na agenda.");
  return pagina;
}
