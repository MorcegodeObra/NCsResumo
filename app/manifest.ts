import type { MetadataRoute } from "next";

/** Instalável no celular, abrindo na agenda (R18). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "App Obra",
    short_name: "App Obra",
    description: "Agenda, NCs e acompanhamento da obra",
    start_url: "/agenda",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#1f3864",
    lang: "pt-BR",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
