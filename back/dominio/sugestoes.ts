// Sugestões da agenda do dono (specs/010 R6, R8). Puro: quem chama traz os pacotes, as células e as ligações em aberto.
import { chave } from "@/compartilhado/obra/catalogo";
import type { Ligacao, Sugestao, Sugestoes } from "@/compartilhado/agenda/tipos";
import type { PacoteVisao } from "@/compartilhado/dominio/tipos";
import type { CelulaRonda } from "@/compartilhado/obra/tipos";

const LIMITE = 10;
// Sem prazo, por último.
const porPrazo = (a: Sugestao, b: Sugestao) => (a.prazo ?? "9999").localeCompare(b.prazo ?? "9999");

export function sugerir(pacotes: PacoteVisao[], celulas: CelulaRonda[], abertas: Ligacao[]): Sugestoes {
  const agendados = new Set(abertas.flatMap((l) => l.codigos ?? []));
  const celulasAgendadas = new Set(abertas.flatMap((l) => (l.celula ? [chave(l.celula)] : [])));

  // NCs: cards de /cards (Aberto e Corrigido), um por bloco e pavimento; o grupo sai se algum pacote já tem tarefa.
  const grupos = new Map<string, PacoteVisao[]>();
  for (const p of pacotes)
    if (p.coluna !== "concluido" && !p.arquivadoEm && p.ncs.length) {
      const g = `${p.bloco} · ${p.pavimento}`;
      grupos.set(g, [...(grupos.get(g) ?? []), p]);
    }
  const ncs = [...grupos]
    .filter(([, ps]) => !ps.some((p) => agendados.has(p.codigo)))
    .map(([local, ps]): Sugestao => ({
      texto: `Verificar NCs do ${local} (${[...new Set(ps.map((p) => p.tarefa))].join(", ")})`,
      prazo: ps.map((p) => p.prazo).filter((d): d is string => !!d).sort()[0] ?? null,
      ligacao: { codigos: ps.map((p) => p.codigo) },
    }))
    .sort(porPrazo)
    .slice(0, LIMITE);

  // FVS: obra em andamento ou pronta com a FVS pendente, das que mudaram há mais tempo.
  const fvs = celulas
    .filter((c) => c.obra > 0 && c.fvs === 0 && !celulasAgendadas.has(chave(c)))
    .sort((a, b) => (a.mudouEm ?? "").localeCompare(b.mudouEm ?? ""))
    .slice(0, LIMITE)
    .map(({ bloco, pavimento, servico }): Sugestao => ({
      texto: `FVS de ${servico} no Bloco ${bloco}, ${pavimento}`,
      prazo: null,
      ligacao: { celula: { bloco, pavimento, servico } },
    }));
  return { ncs, fvs };
}
