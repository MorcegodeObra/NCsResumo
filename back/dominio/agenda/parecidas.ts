// Duração prevista pelas tarefas parecidas já lançadas (pedido do Gabriel, T023).
import { semAcento } from "@/compartilhado/dominio/normalizar";

const VAZIAS = new Set(["para", "pra", "pro", "com", "dos", "das", "nos", "nas", "uma", "que", "por"]);
const palavras = (t: string) =>
  new Set(semAcento(t).toLowerCase().split(/[^a-z]+/).filter((p) => p.length >= 3 && !VAZIAS.has(p)));

/**
 * Parecida = pelo menos 60% das palavras em comum (Jaccard), ignorando números e palavras curtas.
 * Devolve a mediana das durações, arredondada a 5 min, e quantas tarefas pesaram; null sem nenhuma.
 */
export function duracaoParecida(titulo: string, historico: { titulo: string; duracao: number }[]) {
  const a = palavras(titulo);
  if (!a.size) return null;
  const ds = historico
    .filter((h) => {
      const b = palavras(h.titulo);
      const comuns = [...a].filter((p) => b.has(p)).length;
      return comuns / (a.size + b.size - comuns) >= 0.6;
    })
    .map((h) => h.duracao)
    .sort((x, y) => x - y);
  if (!ds.length) return null;
  const meio = ds.length / 2;
  const mediana = ds.length % 2 ? ds[Math.floor(meio)] : (ds[meio - 1] + ds[meio]) / 2;
  return { duracao: Math.max(5, Math.round(mediana / 5) * 5), vezes: ds.length };
}
