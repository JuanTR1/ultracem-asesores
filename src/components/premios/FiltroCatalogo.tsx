"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

export type OpcionFiltro = { href: string; etiqueta: string; activo: boolean; bloqueado?: boolean };

const chip = (o: OpcionFiltro) =>
  `inline-flex min-h-10 items-center rounded-full border px-3.5 text-[14px] font-semibold no-underline ${
    o.activo ? "border-azul bg-azul text-white hover:text-white" : "border-borde-fuerte bg-superficie text-tinta hover:border-azul hover:text-tinta"
  }`;

function Seccion({ titulo, opciones, alElegir }: { titulo: string; opciones: OpcionFiltro[]; alElegir: () => void }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-xs font-bold tracking-[0.14em] text-texto-2 uppercase">{titulo}</h3>
      <div className="flex flex-wrap gap-2">
        {opciones.map((o) => (
          <Link key={o.href + o.etiqueta} href={o.href} className={chip(o)} aria-current={o.activo ? "page" : undefined} scroll={false} onClick={alElegir}>
            {o.bloqueado && (
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" className="mr-1" role="img" aria-label="bloqueado">
                <rect x="3.5" y="7" width="9" height="7" rx="1.5" />
                <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
              </svg>
            )}
            {o.etiqueta}
          </Link>
        ))}
      </div>
    </section>
  );
}

/**
 * Un solo botón «Filtrar» para el catálogo (D-53) que abre un menú con dos secciones: Niveles y
 * Categoría. Los filtros siguen siendo enlaces (?nivel= y ?tipo=), así que funcionan sin JS y se
 * comparten por URL; el menú solo los agrupa. Se cierra con Esc, al hacer clic fuera o al elegir.
 */
export function FiltroCatalogo({ niveles, tipos, activos, limpiarHref }: { niveles: OpcionFiltro[]; tipos: OpcionFiltro[]; activos: string[]; limpiarHref: string }) {
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  const idMenu = useId();

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: MouseEvent) => {
      if (!caja.current?.contains(e.target as Node)) setAbierto(false);
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAbierto(false);
    };
    document.addEventListener("mousedown", fuera);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("mousedown", fuera);
      document.removeEventListener("keydown", tecla);
    };
  }, [abierto]);

  return (
    <div ref={caja} className="relative flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        aria-expanded={abierto}
        aria-controls={idMenu}
        className={`inline-flex min-h-11 items-center gap-2 rounded-control border px-4 text-[15px] font-bold ${abierto || activos.length ? "border-azul bg-azul text-white hover:bg-azul-hover" : "border-borde-fuerte bg-superficie text-tinta hover:border-azul"}`}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 5h18l-7 8v6l-4 2v-8z" />
        </svg>
        Filtrar
        {activos.length > 0 && (
          <span className="grid size-6 place-items-center rounded-full bg-amarillo text-[13px] font-bold text-tinta" aria-label={`${activos.length} filtros activos`}>
            {activos.length}
          </span>
        )}
      </button>
      {activos.length > 0 && (
        <p className="flex flex-wrap items-center gap-x-2 text-sm text-texto-2">
          <span>{activos.join(" · ")}</span>
          <Link href={limpiarHref} scroll={false} className="font-semibold">
            Quitar filtros
          </Link>
        </p>
      )}
      {abierto && (
        <div id={idMenu} className="filtro-menu absolute left-0 top-full z-30 mt-2 flex w-[min(92vw,420px)] flex-col gap-4 rounded-tarjeta border border-borde bg-superficie p-4 shadow-lg">
          <Seccion titulo="Niveles" opciones={niveles} alElegir={() => setAbierto(false)} />
          <Seccion titulo="Categoría" opciones={tipos} alElegir={() => setAbierto(false)} />
        </div>
      )}
    </div>
  );
}
