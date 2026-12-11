"use client";
import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import Botao from "./Botao";

/** Janela por cima da página, montada só quando aberta. <dialog> nativo: Esc fecha e o foco fica dentro. */
export default function Janela({ titulo, aoFechar, classe, children }: { titulo: string; aoFechar: () => void; classe?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current!;
    if (d.showModal) d.showModal();
    else d.setAttribute("open", ""); // o jsdom dos testes não tem showModal
  }, []);
  return (
    <dialog ref={ref} className={["janela", classe].filter(Boolean).join(" ")} aria-labelledby={id} onClose={aoFechar}>
      <div className="cabeca">
        <h2 id={id}>{titulo}</h2>
        <Botao variante="peq" icone={X} onClick={aoFechar}>Fechar</Botao>
      </div>
      {children}
    </dialog>
  );
}
