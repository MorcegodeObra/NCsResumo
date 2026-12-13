"use client";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import Botao from "./ui/Botao";
import { estadoDaCarga } from "./ui/Estado";
import CartaoPacote from "./CartaoPacote";
import Ficha from "./Ficha";
import { usePapel } from "./Moldura";
import { usePacotes } from "@/front/lib/usePacotes";

export default function PaginaFicha({ codigo }: { codigo: string }) {
  const papel = usePapel();
  const { pacotes, erro, trocar, tirar } = usePacotes();
  const router = useRouter();
  const p = pacotes?.find((x) => x.codigo === codigo);
  // shortcut: history.length não diz se a página anterior é deste site; se a ficha vier de um link de fora, Voltar sai do site.
  const voltar = () => (history.length > 1 ? router.back() : router.push("/kanban"));
  return (
    <>
      <p className="no-print">
        <Botao icone={ArrowLeft} onClick={voltar}>
          Voltar
        </Botao>
      </p>
      {estadoDaCarga(erro, !!pacotes, "Carregando a ficha…") ??
        (p ? (
          <>
            <Ficha p={p} papel={papel} onMudou={trocar} onExcluido={tirar} />
            {/* No papel sai o card padrão de /cards, não a página; aria-hidden: na tela ele nem existe. */}
            <div className="grade so-impressao" aria-hidden>
              <CartaoPacote p={p} />
            </div>
          </>
        ) : (
          <p>Esta ficha não está no quadro.</p>
        ))}
    </>
  );
}
