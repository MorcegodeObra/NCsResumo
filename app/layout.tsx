import type { Metadata, Viewport } from "next";
import Moldura from "@/front/componentes/Moldura";
import { SCRIPT_TEMA } from "@/front/estilos/tema";
import "@/front/estilos/globals.css";

export const metadata: Metadata = {
  title: "App Obra",
  description: "Agenda, NCs e acompanhamento da obra",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // O script muda data-tema antes de o React hidratar; por isso o aviso de diferença fica desligado aqui.
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
      </head>
      <body>
        <Moldura>{children}</Moldura>
      </body>
    </html>
  );
}
