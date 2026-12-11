// Backup do Redis → ronda_celulas (specs/009 R11). Só `import type`: o roteiro migrar-ronda.mjs roda este arquivo no Node.
import type { Banco } from "../banco";
import type { CelulaRonda } from "@/compartilhado/obra/tipos";

interface Lido {
  celulas: CelulaRonda[];
  padroes: number;
  desconhecidas: string[];
}

const GRAVAR = `INSERT INTO ronda_celulas (bloco, pavimento, servico, obra, fvs, fiscalizacao, nao_conformes, mudou_em)
SELECT * FROM unnest($1::smallint[], $2::text[], $3::text[], $4::smallint[], $5::smallint[], $6::smallint[], $7::smallint[], $8::timestamptz[])
ON CONFLICT (bloco, pavimento, servico) DO UPDATE SET obra = EXCLUDED.obra, fvs = EXCLUDED.fvs,
  fiscalizacao = EXCLUDED.fiscalizacao, nao_conformes = EXCLUDED.nao_conformes, mudou_em = EXCLUDED.mudou_em`;

/** Sem `gravar`, só conta (nem abre o banco). Gravando, recusa chave desconhecida e Ronda já em uso. */
export async function migrarRonda(banco: Banco, lido: Lido, gravar: boolean) {
  const resumo = { lidas: lido.celulas.length - lido.padroes, padroes: lido.padroes, desconhecidas: lido.desconhecidas, gravadas: 0 };
  if (!gravar) return resumo;
  if (lido.desconhecidas.length) throw new Error(`Chave desconhecida no backup: ${lido.desconhecidas.join(", ")}. Nada foi gravado.`);
  return banco.transacao(async (tx) => {
    // Depois que a equipe usa a Ronda nova, o backup antigo apagaria marcações reais.
    if ((await tx.consulta("SELECT 1 FROM ronda_eventos LIMIT 1")).length) throw new Error("A Ronda nova já tem uso real (ronda_eventos não está vazia). Nada foi gravado.");
    const c = lido.celulas;
    await tx.consulta(GRAVAR, [
      c.map((x) => x.bloco), c.map((x) => x.pavimento), c.map((x) => x.servico), c.map((x) => x.obra),
      c.map((x) => x.fvs), c.map((x) => x.fiscalizacao), c.map((x) => x.naoConformes), c.map((x) => x.mudouEm),
    ]);
    return { ...resumo, gravadas: c.length };
  });
}
