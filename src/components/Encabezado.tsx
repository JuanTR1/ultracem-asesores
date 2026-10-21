import Image from "next/image";
import Link from "next/link";
import { cerrarSesion } from "@/app/acciones/sesion";

/** Encabezado blanco con logo + «ASESORES» (diseño Ultracem Asesores). */
export function Encabezado({ subtitulo, usuario }: { subtitulo?: string; usuario?: string | null }) {
  return (
    <header className="border-b border-borde bg-superficie">
      <div className="mx-auto flex w-full max-w-5xl items-center gap-3 px-4 py-3">
        <Link href="/" className="flex shrink-0 items-center gap-3 no-underline" aria-label="Ultracem Asesores, inicio">
          <Image src="/logo-ultracem.png" alt="Ultracem" width={104} height={37} priority className="h-auto w-[104px]" />
          <span aria-hidden="true" className="h-7 w-px bg-borde" />
          <span className="flex flex-col leading-tight">
            <span className="text-[13px] font-bold tracking-[0.14em] text-azul">ASESORES</span>
            {subtitulo && <span className="text-xs text-texto-2">{subtitulo}</span>}
          </span>
        </Link>
        {usuario && (
          <form action={cerrarSesion} className="ml-auto flex items-center gap-3">
            <span className="hidden max-w-[16ch] truncate text-sm font-semibold sm:inline">{usuario}</span>
            <button
              type="submit"
              className="min-h-11 rounded-control bg-fondo px-3 text-sm font-semibold text-tinta hover:bg-pista"
            >
              Cerrar sesión
            </button>
          </form>
        )}
      </div>
    </header>
  );
}
