import { Archive } from "lucide-react";
import Botao from "../ui/Botao";
import { pacotesApi } from "@/front/lib/api";
import { exigirNome } from "@/front/lib/nome";
import { dataBR } from "@/compartilhado/dominio/datas";
import type { NCVisao, PacoteVisao } from "@/compartilhado/dominio/tipos";
import type { TrocarPor } from "./tipos";

const nomeNc = (n: NCVisao) => `${n.sublocal} ${n.descricao || n.item}`.replace(/\s+/g, " ");

/** As NCs pendentes, agrupadas pelas linhas do card, com a caixa de corrigida e o Arquivar do dono. */
export default function ListaNcs({ p, dono, trocarPor, idTitulo }: { p: PacoteVisao; dono: boolean; trocarPor: TrocarPor; idTitulo: string }) {
  const alternar = (n: NCVisao) =>
    trocarPor(() => (n.situacao === "aberta" ? pacotesApi.marcar(p.codigo, exigirNome(), [n.id]) : pacotesApi.desmarcar(p.codigo, exigirNome(), [n.id])));
  return (
    <section aria-labelledby={idTitulo}>
      <h3 id={idTitulo}>Não conformidades ({p.ncs.length})</h3>
      {!p.ncs.length && <p className="cinza">Nenhuma NC pendente.</p>}
      {p.linhas.map((l, i) => (
        <div key={i} className="linha-nc">
          <h4>{l.texto}</h4>
          <ul>
            {p.ncs
              .filter((n) => l.ncs.includes(n.id))
              .map((n) => (
                <li key={n.id}>
                  <label>
                    <input
                      type="checkbox"
                      checked={n.situacao === "corrigida"}
                      // Corrigida pela planilha (Data Real Correção) não tem marcação para desfazer.
                      disabled={p.coluna === "concluido" || (n.situacao === "corrigida" && !n.marcadaPor)}
                      onChange={() => alternar(n)}
                    />
                    <span>
                      {n.sublocal && <strong>{n.sublocal}: </strong>}
                      {n.descricao || n.item}
                      <small>
                        {[n.item, n.tipo].filter(Boolean).join(" · ")}
                        {n.prazo ? ` · prazo ${dataBR(n.prazo)}` : ""}
                        {n.situacao === "corrigida" ? ` · corrigida${n.marcadaPor ? ` por ${n.marcadaPor}` : ""}` : ""}
                      </small>
                    </span>
                  </label>
                  {dono && (
                    <Botao variante="peq" className="no-print" icone={Archive} aria-label={`Arquivar NC ${nomeNc(n)}`}
                      onClick={() => trocarPor(() => pacotesApi.arquivarNc(p.codigo, n.id))}>
                      Arquivar
                    </Botao>
                  )}
                </li>
              ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

export { nomeNc };
