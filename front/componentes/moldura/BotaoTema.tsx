"use client";
import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { aplicarTema, lerTema, type Tema } from "@/front/estilos/tema";

/** Claro/Escuro, como no modelo (specs/011 R12). */
export default function BotaoTema() {
  const [tema, setTema] = useState<Tema>("escuro");
  useEffect(() => setTema(lerTema()), []); // depois da hidratação, para o HTML do servidor bater
  const escolher = (t: Tema) => (aplicarTema(t), setTema(t));
  return (
    <div className="tema" role="group" aria-label="Tema">
      <button type="button" aria-pressed={tema === "claro"} onClick={() => escolher("claro")} title="Claro">
        <Sun aria-hidden size={16} /><span className="rotulo">Claro</span>
      </button>
      <button type="button" aria-pressed={tema === "escuro"} onClick={() => escolher("escuro")} title="Escuro">
        <Moon aria-hidden size={16} /><span className="rotulo">Escuro</span>
      </button>
    </div>
  );
}
