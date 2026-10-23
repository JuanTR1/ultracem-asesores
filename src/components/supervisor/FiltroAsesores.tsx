"use client";

import { useEffect, useState } from "react";
import { ESTADOS_FILTRO, NOMBRE_ESTADO_FILTRO, type EstadoFiltro, type FiltrosAsesores } from "@/lib/calculos/filtros-asesores";

/**
 * Filtro de una lista de asesores (D-54): búsqueda por nombre o código y chips por estado.
 * Filtra en el navegador al instante (la lista ya está cargada) y solo refleja los filtros en la
 * URL (?q=&estado=) con history.replaceState, sin volver a pedir la página al servidor. El
 * servidor aplica los mismos filtros al pintar la primera vez, así un enlace compartido llega filtrado.
 */
export function useParamsEnUrl<T extends Record<string, string | null>>(inicial: T) {
  const [estado, setEstado] = useState(inicial);
  useEffect(() => {
    const url = new URL(window.location.href);
    for (const [k, v] of Object.entries(estado)) {
      if (v) url.searchParams.set(k, v);
      else url.searchParams.delete(k);
    }
    if (url.href !== window.location.href) window.history.replaceState(window.history.state, "", url);
  }, [estado]);
  return [estado, setEstado] as const;
}

/** Botón de un grupo de opciones (orden, departamento): mismo estilo que los chips de filtro. */
export function chipOpcion(activo: boolean) {
  return `inline-flex min-h-11 items-center rounded-full border px-4 text-[15px] font-semibold ${activo ? "border-azul bg-azul text-white" : "border-borde-fuerte bg-superficie text-tinta hover:border-azul"}`;
}

export function FiltroAsesores({ filtros, onChange, total, visibles }: { filtros: FiltrosAsesores; onChange: (f: FiltrosAsesores) => void; total: number; visibles: number }) {
  const hayFiltro = Boolean(filtros.q) || Boolean(filtros.estado);
  const chip = (activo: boolean) =>
    `inline-flex min-h-10 items-center rounded-full border px-3.5 text-[14px] font-semibold ${
      activo ? "border-azul bg-azul text-white" : "border-borde-fuerte bg-superficie text-tinta hover:border-azul"
    }`;
  const estado = (e: EstadoFiltro | null) => onChange({ ...filtros, estado: e });
  return (
    <div className="flex flex-col gap-2.5">
      <form role="search" className="flex flex-wrap items-center gap-2" onSubmit={(e) => e.preventDefault()}>
        <label className="relative min-w-0 flex-1 basis-56">
          <span className="sr-only">Buscar asesor por nombre</span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-texto-2" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <input
            type="search"
            name="q"
            value={filtros.q}
            onChange={(e) => onChange({ ...filtros, q: e.target.value.slice(0, 60) })}
            placeholder="Buscar por nombre o código…"
            maxLength={60}
            autoComplete="off"
            className="min-h-11 w-full rounded-control border border-borde-fuerte bg-superficie pl-10 pr-3 text-[15px] text-tinta placeholder:text-texto-2 focus:border-azul"
          />
        </label>
      </form>
      <div role="group" aria-label="Filtrar por estado" className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => estado(null)} className={chip(!filtros.estado)} aria-pressed={!filtros.estado}>
          Todos
        </button>
        {ESTADOS_FILTRO.map((e) => (
          <button key={e} type="button" onClick={() => estado(e)} className={chip(filtros.estado === e)} aria-pressed={filtros.estado === e}>
            {NOMBRE_ESTADO_FILTRO[e]}
          </button>
        ))}
        <span className="ml-auto text-sm text-texto-2 tabular-nums" role="status" aria-live="polite">
          {hayFiltro ? `${visibles} de ${total}` : `${total} asesores`}
          {hayFiltro && (
            <>
              {" · "}
              <button type="button" onClick={() => onChange({ q: "", estado: null })} className="font-semibold text-azul">
                Quitar filtros
              </button>
            </>
          )}
        </span>
      </div>
    </div>
  );
}
