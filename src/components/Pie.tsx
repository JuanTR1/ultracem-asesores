import { PRODUCTO } from "@/lib/config";

export function Pie() {
  return (
    <footer className="mx-auto w-full max-w-5xl px-4 pb-8 pt-4 text-[13px] text-texto-2">
      {PRODUCTO.nombre} · <span className="tabular-nums">v{PRODUCTO.version}</span> · Copiloto comercial para el canal
      distribución. Nombre y mascota son propuestas sujetas a aprobación de Ultracem.
    </footer>
  );
}
