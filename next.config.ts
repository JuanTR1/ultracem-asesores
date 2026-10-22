import type { NextConfig } from "next";

// cacheComponents queda desactivado (D-19): las vistas dependen de la sesión (cookies)
// y de datos que cambian (metas, tareas); se renderizan dinámicamente.
const nextConfig: NextConfig = {
  experimental: {
    // Fotos de premios (B14): máximo 2 MB por imagen + datos del formulario (D-34).
    serverActions: { bodySizeLimit: "3mb" },
  },
  turbopack: {
    // Raíz explícita: evita que Next tome un package-lock.json de una carpeta superior.
    root: process.cwd(),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
