import Link from "next/link";
import type { LucideIcon } from "lucide-react";

type Variante = "destaque" | "perigo" | "peq";
type Comum = { icone?: LucideIcon; variante?: Variante; children: React.ReactNode };
type ComoBotao = Comum & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children"> & { href?: undefined };
type ComoLink = Comum & { href: string; className?: string };

/** O botão padrão do sistema, com ícone opcional; com `href`, é um link com cara de botão. */
export default function Botao({ icone: Icone, variante, children, className, ...resto }: ComoBotao | ComoLink) {
  const classe = ["botao", variante, className].filter(Boolean).join(" ");
  const conteudo = (
    <>
      {/* Sem espaço entre o ícone e o texto: o .botao já tem gap. */}
      {Icone && <Icone aria-hidden size={variante === "peq" ? 14 : 16} />}
      {children}
    </>
  );
  if ("href" in resto && resto.href !== undefined)
    return (
      <Link href={resto.href} className={classe}>
        {conteudo}
      </Link>
    );
  return (
    <button type="button" className={classe} {...(resto as React.ButtonHTMLAttributes<HTMLButtonElement>)}>
      {conteudo}
    </button>
  );
}
