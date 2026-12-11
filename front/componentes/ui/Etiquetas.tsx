import { X } from "lucide-react";

/** Os filtros ativos, embaixo da busca; tocar tira o filtro (specs/009 R13). */
export default function Etiquetas({ itens }: { itens: [rotulo: string, tirar: () => void][] }) {
  if (!itens.length) return null;
  return (
    <ul className="etiquetas no-print" aria-label="Filtros ativos">
      {itens.map(([rotulo, tirar]) => (
        <li key={rotulo}>
          <button type="button" className="etiqueta" onClick={tirar} aria-label={`Tirar o filtro ${rotulo}`}>
            {rotulo} <X aria-hidden size={12} />
          </button>
        </li>
      ))}
    </ul>
  );
}
