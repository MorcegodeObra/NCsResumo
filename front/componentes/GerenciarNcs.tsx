"use client";
import { useState } from "react";
import { Archive, CircleCheckBig, FileUp } from "lucide-react";
import Arquivo from "./Arquivo";
import { usePapel } from "./Moldura";
import Resolvidas from "./Resolvidas";
import Janela from "./ui/Janela";
import type { Acao } from "./ui/MenuAcoes";
import type { PacoteVisao } from "@/compartilhado/dominio/tipos";

/** O que é das NCs e não é imprimir: Importar, Concluídos e o Arquivo do dono (specs/008 R22, R23), no menu Ações (009 R14). */
export function useGerenciarNcs(aoMudar?: (p: PacoteVisao) => void) {
  const papel = usePapel();
  const [aberta, setAberta] = useState<"resolvidas" | "arquivo" | null>(null);
  const fechar = () => setAberta(null);
  const acoes: (Acao | false)[] = [
    { rotulo: "Importar planilha", icone: FileUp, href: "/importar" },
    { rotulo: "Concluídos", icone: CircleCheckBig, fazer: () => setAberta("resolvidas") },
    papel === "dono" && { rotulo: "Arquivo", icone: Archive, fazer: () => setAberta("arquivo") },
  ];
  const janela =
    aberta === "resolvidas" ? <Janela titulo="Pacotes concluídos" aoFechar={fechar}><Resolvidas /></Janela>
    : aberta === "arquivo" ? <Janela titulo="Arquivo" aoFechar={fechar}><Arquivo aoMudar={aoMudar} /></Janela>
    : null;
  return { acoes, janela };
}
