import Image from "next/image";
import Link from "next/link";
import { cerrarSesion } from "@/app/acciones/sesion";
import { NavSupervisor } from "@/components/NavSupervisor";
import { Pie } from "@/components/Pie";
import { requerirAdmin } from "@/lib/supabase/sesion";

export const dynamic = "force-dynamic";

/** Marco de la vista supervisor (rol admin). Un asesor que llegue aquí vuelve a su vista. */
export default async function LayoutSupervisor({ children }: LayoutProps<"/supervisor">) {
  const perfil = await requerirAdmin();
  return (
    <div className="flex min-h-full flex-1 flex-col lg:flex-row">
      {/* Escritorio: barra lateral */}
      <aside className="hidden w-[260px] shrink-0 flex-col gap-6 border-r border-borde bg-superficie px-4 py-6 lg:flex">
        <Link href="/supervisor" className="flex flex-col gap-2.5 px-2 no-underline" aria-label="Ultracem Asesores, panel del equipo">
          <Image src="/logo-ultracem.png" alt="Ultracem" width={140} height={50} priority className="h-auto w-[140px]" />
          <span className="flex flex-col leading-tight">
            <span className="text-[13px] font-bold tracking-[0.14em] text-azul">ASESORES</span>
            <span className="text-[13px] text-texto-2">Supervisión</span>
          </span>
        </Link>
        <NavSupervisor variante="lateral" />
        <form action={cerrarSesion} className="mt-auto flex flex-col gap-2 px-2">
          <span className="truncate text-sm font-semibold">{perfil.nombre}</span>
          <button type="submit" className="min-h-11 rounded-control bg-fondo px-3 text-left text-sm font-semibold hover:bg-pista">
            Cerrar sesión
          </button>
        </form>
      </aside>

      {/* Móvil y tableta: encabezado + pestañas */}
      <header className="border-b border-borde bg-superficie lg:hidden">
        <div className="flex items-center gap-3 px-4 py-3">
          <Link href="/supervisor" className="flex shrink-0 items-center gap-3 no-underline" aria-label="Ultracem Asesores, panel del equipo">
            <Image src="/logo-ultracem.png" alt="Ultracem" width={104} height={37} priority className="h-auto w-[104px]" />
            <span aria-hidden="true" className="h-7 w-px bg-borde" />
            <span className="flex flex-col leading-tight">
              <span className="text-[13px] font-bold tracking-[0.14em] text-azul">ASESORES</span>
              <span className="text-xs text-texto-2">Supervisión</span>
            </span>
          </Link>
          <form action={cerrarSesion} className="ml-auto">
            <button type="submit" className="min-h-11 rounded-control bg-fondo px-3 text-sm font-semibold hover:bg-pista">
              Salir
            </button>
          </form>
        </div>
        <NavSupervisor variante="pestanas" />
      </header>

      <div className="flex min-w-0 flex-1 flex-col">
        <main className="flex w-full max-w-[1200px] flex-1 flex-col gap-5 px-4 py-5 lg:px-8 lg:py-7">{children}</main>
        <Pie />
      </div>
    </div>
  );
}
