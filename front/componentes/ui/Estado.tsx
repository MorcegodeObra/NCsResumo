import { LoaderCircle } from "lucide-react";

/**
 * O que toda tela mostra enquanto os dados não chegam: o erro, ou "Carregando…" com o círculo.
 * Devolve null quando os dados chegaram e a tela pode seguir.
 */
export function estadoDaCarga(erro: string, pronto: boolean, carregando: string): React.ReactElement | null {
  if (erro)
    return (
      <p role="alert" className="erro">
        {erro}
      </p>
    );
  if (!pronto)
    return (
      <p className="cinza andamento">
        <LoaderCircle aria-hidden size={18} className="girando" /> {carregando}
      </p>
    );
  return null;
}
