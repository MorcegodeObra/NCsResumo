"use client";
import { useState } from "react";
import { Archive, CircleCheckBig, FileUp } from "lucide-react";
import Arquivo from "./Arquivo";
import { usePapel } from "./Moldura";
import Resolvidas from "./Resolvidas";
import Botao from "./ui/Botao";
import Janela from "./ui/Janela";
import type { PacoteVisao } from "@/compartilhado/dominio/tipos";

/** O que é das NCs e não é imprimir: Importar, Concluídos e o Arquivo do dono (specs/008 R22, R23). */
export default function GerenciarNcs({ aoMudar }: { aoMudar?: (p: PacoteVisao) => void }) {
  const papel = usePapel();
  const [aberta, setAberta] = useState<"resolvidas" | "arquivo" | null>(null);
  const fechar = () => setAberta(null);
  return (
    <div className="barra-acoes no-print">
      <Botao href="/importar" icone={FileUp}>Importar planilha</Botao>
      <Botao icone={CircleCheckBig} onClick={() => setAberta("resolvidas")}>Concluídos</Botao>
      {papel === "dono" && <Botao icone={Archive} onClick={() => setAberta("arquivo")}>Arquivo</Botao>}
      {aberta === "resolvidas" && <Janela titulo="Pacotes concluídos" aoFechar={fechar}><Resolvidas /></Janela>}
      {aberta === "arquivo" && <Janela titulo="Arquivo" aoFechar={fechar}><Arquivo aoMudar={aoMudar} /></Janela>}
    </div>
  );
}
