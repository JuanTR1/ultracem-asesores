import type { MetadataRoute } from "next";

/** App instalable (D-45): en iPhone los avisos push solo funcionan si se agrega a la pantalla de inicio. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Ultracem | Asesores",
    short_name: "Asesores",
    description: "Copiloto comercial de Ultracem con Cemi.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#F4F6F9",
    theme_color: "#0B4A94",
    lang: "es-CO",
    icons: [
      { src: "/iconos/icono-192.png", sizes: "192x192", type: "image/png" },
      { src: "/iconos/icono-512.png", sizes: "512x512", type: "image/png" },
      { src: "/iconos/icono-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
