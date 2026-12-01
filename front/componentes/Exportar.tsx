"use client";
import { useState } from "react";
import { MessageCircle } from "lucide-react";
import { baixar, pacotesParaCSV, pacotesParaTexto, pacotesParaWhatsApp } from "@/front/lib/exportar";
import type { PacoteVisao } from "@/compartilhado/dominio/tipos";

/** Copia, baixa ou imprime os pacotes de Aberto e Corrigido. `titulo`: o da mensagem do WhatsApp. */
export default function Exportar({ pacotes, titulo = "NCs do dia" }: { pacotes: PacoteVisao[]; titulo?: string }) {
  const [copiado, setCopiado] = useState("");
  const [erro, setErro] = useState("");

  async function copiar(texto: string, aviso: string) {
    setErro("");
    setCopiado("");
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(aviso);
    } catch {
      setErro("Não foi possível copiar o texto.");
    }
  }

  return (
    <div className="botoes">
      <button type="button" className="botao" onClick={() => copiar(pacotesParaTexto(pacotes), "Texto copiado.")}>Copiar texto</button>
      <button type="button" className="botao destaque" onClick={() => copiar(pacotesParaWhatsApp(pacotes, titulo), "Mensagem copiada: cole no grupo do WhatsApp.")}>
        <MessageCircle aria-hidden size={16} /> Copiar para WhatsApp
      </button>
      <button type="button" className="botao" onClick={() => baixar("ncs.csv", pacotesParaCSV(pacotes), "text/csv;charset=utf-8")}>Baixar CSV</button>
      <button type="button" className="botao" onClick={() => window.print()}>Imprimir</button>
      {copiado && <p className="cinza" aria-live="polite">{copiado}</p>}
      {erro && <p role="alert" className="erro">{erro}</p>}
    </div>
  );
}
