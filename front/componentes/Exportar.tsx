"use client";
import { useEffect, useState } from "react";
import { Check, Copy, FileDown, Printer } from "lucide-react";
import { baixar, pacotesParaCSV, pacotesParaTexto, pacotesParaWhatsApp } from "@/front/lib/exportar";
import type { PacoteVisao } from "@/compartilhado/dominio/tipos";
import type { Acao } from "./ui/MenuAcoes";

/**
 * Copiar, baixar e imprimir os pacotes de Aberto e Corrigido: `acoes` vão para o menu Ações e `whatsapp` fica à vista
 * (specs/009 R14). Os pacotes vêm na hora da ação. `titulo`: o da mensagem do WhatsApp; `onImprimir`: troca o imprimir
 * direto (ex.: abrir a escolha).
 */
export function useExportar() {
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

  const acoes = (pacotes: PacoteVisao[], onImprimir?: () => void): Acao[] => [
    { rotulo: "Copiar texto", icone: Copy, fazer: () => copiar(pacotesParaTexto(pacotes), "Texto copiado.") },
    { rotulo: "Baixar CSV", icone: FileDown, fazer: () => baixar("ncs.csv", pacotesParaCSV(pacotes), "text/csv;charset=utf-8") },
    { rotulo: "Imprimir", icone: Printer, fazer: onImprimir ?? (() => window.print()) },
  ];
  const whatsapp = (pacotes: PacoteVisao[], titulo = "NCs do dia") => copiar(pacotesParaWhatsApp(pacotes, titulo), "Mensagem copiada: cole no grupo do WhatsApp.");
  const aviso = (
    <>
      <p className="toast no-print" role="status" hidden={!copiado}>
        <Check aria-hidden size={16} /> {copiado}
      </p>
      {erro && <p role="alert" className="erro no-print">{erro}</p>}
    </>
  );
  return { acoes, whatsapp, aviso };
}
