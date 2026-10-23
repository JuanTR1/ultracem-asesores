import Link from "next/link";
import { ESTADOS_FILTRO, NOMBRE_ESTADO_FILTRO, urlConFiltros, type FiltrosAsesores } from "@/lib/calculos/filtros-asesores";

/**
 * Filtro de una lista de asesores (D-54): búsqueda por nombre (formulario GET, funciona sin JS) y
 * chips por estado del semáforo. Todo queda en la URL (?q=&estado=) junto con los demás parámetros
 * de la página (`fijos`, p. ej. dep u orden), así se comparte y se mantiene al navegar.
 */
export function FiltroAsesores({ base, filtros, fijos = {}, total, visibles }: { base: string; filtros: FiltrosAsesores; fijos?: Record<string, string | null | undefined>; total: number; visibles: number }) {
  const hayFiltro = Boolean(filtros.q) || Boolean(filtros.estado);
  const chip = (activo: boolean) =>
    `inline-flex min-h-10 items-center rounded-full border px-3.5 text-[14px] font-semibold no-underline ${
      activo ? "border-azul bg-azul text-white hover:text-white" : "border-borde-fuerte bg-superficie text-tinta hover:border-azul hover:text-tinta"
    }`;
  return (
    <div className="flex flex-col gap-2.5">
      <form action={base} method="get" role="search" className="flex flex-wrap items-center gap-2">
        {Object.entries(fijos).map(([k, v]) => v && <input key={k} type="hidden" name={k} value={v} />)}
        {filtros.estado && <input type="hidden" name="estado" value={filtros.estado} />}
        <label className="relative min-w-0 flex-1 basis-56">
          <span className="sr-only">Buscar asesor por nombre</span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-texto-2" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <input
            type="search"
            name="q"
            defaultValue={filtros.q}
            placeholder="Buscar por nombre o código…"
            maxLength={60}
            className="min-h-11 w-full rounded-control border border-borde-fuerte bg-superficie pl-10 pr-3 text-[15px] text-tinta placeholder:text-texto-2 focus:border-azul"
          />
        </label>
        <button type="submit" className="min-h-11 rounded-control bg-azul px-4 text-[15px] font-bold text-white hover:bg-azul-hover">
          Buscar
        </button>
      </form>
      <nav aria-label="Filtrar por estado" className="flex flex-wrap items-center gap-2">
        <Link href={urlConFiltros(base, { ...fijos, q: filtros.q })} className={chip(!filtros.estado)} aria-current={!filtros.estado ? "page" : undefined} scroll={false}>
          Todos
        </Link>
        {ESTADOS_FILTRO.map((e) => (
          <Link key={e} href={urlConFiltros(base, { ...fijos, q: filtros.q, estado: e })} className={chip(filtros.estado === e)} aria-current={filtros.estado === e ? "page" : undefined} scroll={false}>
            {NOMBRE_ESTADO_FILTRO[e]}
          </Link>
        ))}
        <span className="ml-auto text-sm text-texto-2 tabular-nums" role="status">
          {hayFiltro ? `${visibles} de ${total}` : `${total} asesores`}
          {hayFiltro && (
            <>
              {" · "}
              <Link href={urlConFiltros(base, fijos)} scroll={false} className="font-semibold">
                Quitar filtros
              </Link>
            </>
          )}
        </span>
      </nav>
    </div>
  );
}
