"use client";

import { useEffect, useId, useRef, useState } from "react";

export type CambioReciente = { quien: string; texto: string; cuando: string };

/**
 * Botón azul cuadrado con esquinas redondeadas (D-54) que abre un panel con los últimos cambios de
 * metas. Va a la derecha de los filtros de zona en Metas. Se cierra con Esc, clic fuera o la ×.
 */
export function CambiosRecientes({ cambios }: { cambios: CambioReciente[] }) {
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  const idPanel = useId();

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
    <div ref={caja} className="relative ml-auto">
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        aria-expanded={abierto}
        aria-controls={idPanel}
        aria-label={`Cambios recientes de metas${cambios.length ? `: ${cambios.length}` : ""}`}
        title="Cambios recientes"
        className={`relative grid size-11 place-items-center overflow-hidden rounded-control border-[1.5px] text-white transition-transform hover:scale-105 ${abierto ? "border-azul-hover bg-azul-hover" : "border-azul bg-azul hover:bg-azul-hover"}`}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cambios.length > 0 ? "-translate-x-0.5 translate-y-0.5" : ""}>
          <path d="M3 12a9 9 0 1 0 3-6.7" />
          <path d="M3 4v5h5" />
          <path d="M12 8v4l3 2" />
        </svg>
        {/* El contador va dentro del botón: fuera lo recortaban los contenedores (overflow). */}
        {cambios.length > 0 && (
          <span aria-hidden="true" className="absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-amarillo px-1 text-[10px] font-bold leading-none text-tinta">
            {cambios.length > 99 ? "99+" : cambios.length}
          </span>
        )}
      </button>
      {abierto && (
        <section
          id={idPanel}
          aria-label="Cambios recientes de metas"
          className="absolute right-0 top-full z-30 mt-2 w-[min(92vw,420px)] rounded-tarjeta border border-borde bg-superficie p-4 shadow-lg"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="font-texto text-lg font-bold">Cambios recientes</h2>
            <button type="button" onClick={() => setAbierto(false)} aria-label="Cerrar" className="grid size-9 place-items-center rounded-control text-xl text-texto-2 hover:bg-azul-100">
              ×
            </button>
          </div>
          <p className="mb-2 text-sm text-texto-2">Cada cambio de meta queda registrado con el valor anterior y el nuevo.</p>
          {cambios.length === 0 ? (
            <p className="text-texto-2">Aún no hay cambios de metas.</p>
          ) : (
            <ul className="max-h-[60vh] divide-y divide-pista overflow-y-auto">
              {cambios.map((c, i) => (
                <li key={`${c.cuando}-${i}`} className="py-2 text-[15px]">
                  <strong>{c.quien}</strong>: {c.texto}
                  <span className="block text-sm text-texto-2">{c.cuando}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
