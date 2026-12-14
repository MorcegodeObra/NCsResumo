"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CalendarClock, CircleAlert, CircleCheck, Flame, type LucideIcon } from "lucide-react";
import type { RespostaInicio } from "@/compartilhado/dominio/inicio";
import { inicioApi } from "@/front/lib/api";
import { usePapel } from "../Moldura";
import { estadoDaCarga } from "../ui/Estado";
import BarrasPavimento from "./BarrasPavimento";
import GraficoSemanas from "./GraficoSemanas";
import MaisAntigas from "./MaisAntigas";

type Cartao = { href: string; icone: LucideIcon; numero: string; nome: string; detalhe?: string; tom: string };

/** Página Início (specs/011 R19 a R25): cartões no celular e no PC; gráficos e tabela só no PC. */
export default function Inicio() {
  const papel = usePapel();
  const [dados, setDados] = useState<RespostaInicio | null>(null);
  const [erro, setErro] = useState("");
  useEffect(() => void inicioApi.ler().then(setDados, (e) => setErro(e.message)), []);

  const estado = estadoDaCarga(erro, !!dados, "Carregando o resumo…");
  if (estado) return estado;
  const { cartoes, semanas, pavimentos, antigas } = dados!;
  const hoje = cartoes.tarefasHoje;
  const lista: Cartao[] = [
    { href: "/cards", icone: CircleAlert, numero: String(cartoes.abertas), nome: "Pacotes abertos", detalhe: "Aberto e Corrigido", tom: "serie-1" },
    { href: "/cards", icone: Flame, numero: String(cartoes.urgentes), nome: "Urgentes", detalhe: "pacotes urgentes", tom: "laranja" },
    { href: "/kanban", icone: CircleCheck, numero: String(cartoes.concluidasSemana), nome: "Concluídos na semana", detalhe: "desde segunda", tom: "verde" },
  ];
  if (papel === "dono")
    lista.push(hoje
      ? { href: "/agenda", icone: CalendarClock, numero: String(hoje.total), nome: "Tarefas de hoje", detalhe: `${hoje.pendentes} pendentes`, tom: "acento" }
      : { href: "/agenda", icone: CalendarClock, numero: "—", nome: "Tarefas de hoje", detalhe: "Agenda indisponível", tom: "acento" });

  return (
    <div className="inicio">
      <ul className="cartoes-resumo">
        {lista.map((c) => (
          <li key={c.nome}>
            <Link href={c.href} className={`cartao-resumo tom-${c.tom}`}>
              <span className="icone-resumo" aria-hidden><c.icone size={22} /></span>
              <strong>{c.numero}</strong>
              <span>{c.nome}</span>
              {c.detalhe && <small>{c.detalhe}</small>}
            </Link>
          </li>
        ))}
      </ul>
      <div className="paineis so-computador">
        <GraficoSemanas semanas={semanas} />
        {pavimentos && <BarrasPavimento pavimentos={pavimentos} />}
        <MaisAntigas antigas={antigas} />
      </div>
    </div>
  );
}
