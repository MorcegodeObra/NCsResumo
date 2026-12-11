import { agrupar, type Vista } from "@/front/lib/ronda/ronda";

export type Folha = "aq" | "af" | "disponiveis";
export const NOME_FOLHA: Record<Folha, string> = { aq: "Aguardando qualidade", af: "Aguardando fiscalização", disponiveis: "Disponíveis para executar" };

/** Folha de impressão (R6): só aparece no papel. Esperas do mais antigo ao mais novo; disponíveis por serviço e bloco. */
export default function FolhaRonda({ folha, vistas }: { folha: Folha; vistas: Vista[] }) {
  const titulo = `${NOME_FOLHA[folha]} — ${new Date().toLocaleDateString("pt-BR")}`;
  if (folha === "disponiveis") {
    const linhas = agrupar(vistas.filter((v) => v.s.k === "lib"), "servico").flatMap(([, g]) => g);
    return (
      <section className="so-impressao folha-ronda">
        <h2>{titulo}</h2>
        <table>
          <thead><tr><th>Serviço</th><th>Bloco</th><th>Pavimento</th></tr></thead>
          <tbody>
            {linhas.map(({ c }) => <tr key={`${c.servico}|${c.bloco}|${c.pavimento}`}><td>{c.servico}</td><td>{c.bloco}</td><td>{c.pavimento}</td></tr>)}
          </tbody>
        </table>
      </section>
    );
  }
  // sem data de mudança (d nulo) vai para o fim
  const linhas = vistas.filter((v) => v.s.k === folha).sort((a, b) => (b.s.d ?? -1) - (a.s.d ?? -1));
  return (
    <section className="so-impressao folha-ronda">
      <h2>{titulo}</h2>
      <table>
        <thead><tr><th>Bloco</th><th>Pavimento</th><th>Serviço</th><th>Dias</th></tr></thead>
        <tbody>
          {linhas.map(({ c, s }) => (
            <tr key={`${c.bloco}|${c.pavimento}|${c.servico}`}><td>{c.bloco}</td><td>{c.pavimento}</td><td>{c.servico}</td><td>{s.d ?? "—"}</td></tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
