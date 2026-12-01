import { useState } from "react";
import { Save } from "lucide-react";
import Botao from "../ui/Botao";
import { pacotesApi } from "@/front/lib/api";
import type { PacoteVisao } from "@/compartilhado/dominio/tipos";
import type { TrocarPor } from "./tipos";

/** Possível resolução: o dono escreve; a equipe e a impressão só leem. */
export default function Resolucao({ p, dono, trocarPor, idTitulo }: { p: PacoteVisao; dono: boolean; trocarPor: TrocarPor; idTitulo: string }) {
  const [texto, setTexto] = useState(p.resolucao);
  const [salva, setSalva] = useState(false);
  if (!dono && !p.resolucao) return null;

  function salvar(e: React.FormEvent) {
    e.preventDefault();
    void trocarPor(async () => {
      const novo = await pacotesApi.definirResolucao(p.codigo, texto);
      // Não troca o que o dono digitou enquanto gravava.
      setTexto((t) => (t === texto ? novo.resolucao : t));
      setSalva(true);
      return novo;
    });
  }

  return (
    <section aria-labelledby={idTitulo}>
      <h3 id={idTitulo}>Possível resolução</h3>
      {/* O dono já vê o texto no campo; este é o da leitura e o da impressão. */}
      <p className={`texto-resolucao${dono ? " so-impressao" : ""}`}>{p.resolucao}</p>
      {dono && (
        <form className="resolver no-print" onSubmit={salvar}>
          <textarea
            aria-label="Texto da possível resolução"
            rows={4}
            maxLength={1000}
            value={texto}
            onChange={(e) => {
              setTexto(e.target.value);
              setSalva(false);
            }}
          />
          <Botao type="submit" icone={Save}>
            Salvar resolução
          </Botao>
          {salva && <p className="cinza" aria-live="polite">Resolução salva.</p>}
        </form>
      )}
    </section>
  );
}
