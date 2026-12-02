"use client";
import { useEffect, useState } from "react";
import { Check, MessageCircle } from "lucide-react";
import { baixar, pacotesParaCSV, pacotesParaTexto, pacotesParaWhatsApp } from "@/front/lib/exportar";
import type { PacoteVisao } from "@/compartilhado/dominio/tipos";

/** Copia, baixa ou imprime os pacotes de Aberto e Corrigido. `titulo`: o da mensagem do WhatsApp; `onImprimir`: troca o imprimir direto (ex.: abrir a escolha). */
export default function Exportar({ pacotes, titulo = "NCs do dia", onImprimir }: { pacotes: PacoteVisao[]; titulo?: string; onImprimir?: () => void }) {
  const [copiado, setCopiado] = useState("");
  const [erro, setErro] = useState("");

  // O aviso flutua sobre a página e some sozinho.
  useEffect(() => {
    if (!copiado) return;
    const t = setTimeout(() => setCopiado(""), 3500);
    return () => clearTimeout(t);
  }, [copiado]);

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
      <button type="button" className="botao" onClick={onImprimir ?? (() => window.print())}>Imprimir</button>
      <p className="toast no-print" role="status" hidden={!copiado}>
        <Check aria-hidden size={16} /> {copiado}
      </p>
      {erro && <p role="alert" className="erro">{erro}</p>}
    </div>
  );
}
