import { ArchiveRestore } from "lucide-react";
import Botao from "../ui/Botao";
import { pacotesApi } from "@/front/lib/api";
import { dataBR } from "@/compartilhado/dominio/datas";
import type { PacoteVisao } from "@/compartilhado/dominio/tipos";
import { nomeNc } from "./ListaNcs";
import type { TrocarPor } from "./tipos";

/** As NCs que o dono arquivou neste card, com o Desarquivar. */
export default function NcsArquivadas({ p, trocarPor, idTitulo }: { p: PacoteVisao; trocarPor: TrocarPor; idTitulo: string }) {
  if (!p.arquivadas.length) return null;
  return (
    <section className="no-print" aria-labelledby={idTitulo}>
      <h3 id={idTitulo}>NCs arquivadas ({p.arquivadas.length})</h3>
      <ul className="arquivadas">
        {p.arquivadas.map((n) => (
          <li key={n.id}>
            <span>
              {n.sublocal && <strong>{n.sublocal}: </strong>}
              {n.descricao || n.item}
              <small>arquivada em {dataBR(n.arquivadaEm!)}</small>
            </span>
            <Botao variante="peq" icone={ArchiveRestore} aria-label={`Desarquivar NC ${nomeNc(n)}`}
              onClick={() => trocarPor(() => pacotesApi.desarquivarNc(p.codigo, n.id))}>
              Desarquivar
            </Botao>
          </li>
        ))}
      </ul>
    </section>
  );
}
