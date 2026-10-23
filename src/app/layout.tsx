import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import { cookies } from "next/headers";
import { PRODUCTO } from "@/lib/config";
import "./globals.css";

const barlow = Barlow({
  variable: "--font-barlow",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const barlowCondensed = Barlow_Condensed({
  variable: "--font-barlow-condensed",
  subsets: ["latin"],
  weight: ["600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: PRODUCTO.nombre, template: `%s · ${PRODUCTO.nombre}` },
  description: PRODUCTO.lema,
  // Al declarar `icons` hay que listar también el favicon: si no, solo sale el de Apple y la pestaña queda sin ícono.
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "32x32" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: "/iconos/apple-touch-icon.png",
  },
  appleWebApp: { capable: true, title: "Asesores", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#0B4A94" },
    { media: "(prefers-color-scheme: dark)", color: "#0D1420" },
  ],
  width: "device-width",
  initialScale: 1,
  // Con el teclado en pantalla el área visible se encoge en vez de taparse (chat con Cemi, D-56).
  interactiveWidget: "resizes-content",
};

import { Nubes } from "@/components/Nubes";

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Tema elegido en el menú de perfil (D-41). «auto» no pone atributo: manda prefers-color-scheme.
  // Se lee en el servidor para pintar con el tema correcto desde el primer byte (sin parpadeo).
  const tema = (await cookies()).get("tema")?.value;
  return (
    <html
      lang="es-CO"
      data-theme={tema === "claro" || tema === "oscuro" ? tema : undefined}
      className={`${barlow.variable} ${barlowCondensed.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <Nubes />
        {children}
      </body>
    </html>
  );
}
