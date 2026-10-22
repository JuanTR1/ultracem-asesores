"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { leerAvisos, marcarLeidas, type Avisito } from "@/app/acciones/avisos";

const fecha = (iso: string) => new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "America/Bogota" }).format(new Date(iso));

/**
 * Campanita de avisos de Cemi en el encabezado (D-45): contador de no leídas y panel con el
 * historial. Funciona aunque no haya push configurado. Se cierra con Esc o clic fuera.
 */
export function Campanita({ enlacePreferencias, abrirHacia = "abajo" }: { enlacePreferencias: string; abrirHacia?: "abajo" | "arriba" }) {
  const [abierta, setAbierta] = useState(false);
  const [estado, setEstado] = useState<{ disponible: boolean; avisos: Avisito[]; noLeidas: number } | null>(null);
  const caja = useRef<HTMLDivElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const id = useId();

  const cargar = async () => setEstado(await leerAvisos());
  useEffect(() => {
    let vivo = true;
    leerAvisos().then((r) => vivo && setEstado(r));
    return () => {
      vivo = false;
    };
  }, []);
  useEffect(() => {
    if (!abierta) return;
    const fuera = (e: MouseEvent | TouchEvent) => caja.current && !caja.current.contains(e.target as Node) && setAbierta(false);
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAbierta(false);
        boton.current?.focus();
      }
    };
    document.addEventListener("mousedown", fuera);
    document.addEventListener("touchstart", fuera);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("mousedown", fuera);
      document.removeEventListener("touchstart", fuera);
      document.removeEventListener("keydown", tecla);
    };
  }, [abierta]);

  const n = estado?.noLeidas ?? 0;
  return (
    <div ref={caja} className="relative">
      <button
        ref={boton}
        type="button"
        aria-label={n > 0 ? `Avisos de Cemi: ${n} sin leer` : "Avisos de Cemi"}
        aria-expanded={abierta}
        aria-controls={id}
        onClick={() => {
          setAbierta((a) => !a);
          if (!abierta) void cargar();
        }}
        className="relative grid size-11 place-items-center rounded-full text-tinta hover:bg-fondo"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 20a2 2 0 0 0 4 0" />
        </svg>
        {n > 0 && (
          <span aria-hidden="true" className="absolute right-0.5 top-0.5 grid min-w-5 place-items-center rounded-full bg-critico-relleno px-1 text-[11px] font-bold leading-5 text-white">
            {n > 9 ? "9+" : n}
          </span>
        )}
      </button>
      {abierta && (
        <div
          id={id}
          role="dialog"
          aria-label="Avisos de Cemi"
          className={`z-40 rounded-tarjeta border border-borde bg-superficie p-2 shadow-lg ${abrirHacia === "abajo" ? "fixed inset-x-3 top-[calc(env(safe-area-inset-top)+64px)] sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80" : "absolute bottom-full right-0 mb-2 w-[236px]"}`}
        >
          <div className="flex items-center justify-between gap-2 px-2 pb-1.5 pt-1">
            <span className="font-titulo text-lg font-bold">Avisos de Cemi</span>
            {n > 0 && (
              <button
                type="button"
                onClick={async () => {
                  await marcarLeidas();
                  await cargar();
                }}
                className="min-h-9 rounded-control px-2 text-[13px] font-semibold text-azul hover:bg-fondo"
              >
                Marcar todas como leídas
              </button>
            )}
          </div>
          {estado === null ? (
            <p className="px-2 py-3 text-sm text-texto-2" role="status">
              Cargando…
            </p>
          ) : !estado.disponible ? (
            <p className="px-2 py-3 text-sm text-texto-2">Los avisos estarán disponibles pronto.</p>
          ) : estado.avisos.length === 0 ? (
            <p className="px-2 py-3 text-sm text-texto-2">Aún no tienes avisos. Cemi te escribirá aquí.</p>
          ) : (
            <ul className="max-h-[60vh] divide-y divide-pista overflow-auto">
              {estado.avisos.map((a) => (
                <li key={a.id}>
                  <Link
                    href={a.url ?? "#"}
                    onClick={() => {
                      if (!a.leida) void marcarLeidas([a.id]);
                      setAbierta(false);
                    }}
                    className="flex gap-2 rounded-control px-2 py-2.5 text-tinta no-underline hover:bg-fondo hover:text-tinta"
                  >
                    <span aria-hidden="true" className={`mt-1.5 size-2 shrink-0 rounded-full ${a.leida ? "bg-transparent" : "bg-azul"}`} />
                    <span className="min-w-0">
                      <span className={`block text-[15px] ${a.leida ? "font-semibold" : "font-bold"}`}>
                        {a.titulo}
                        {!a.leida && <span className="sr-only"> (sin leer)</span>}
                      </span>
                      <span className="block text-sm text-texto-2">{a.cuerpo}</span>
                      <span className="block text-[12px] text-texto-2">{fecha(a.creada_en)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link href={enlacePreferencias} onClick={() => setAbierta(false)} className="mt-1 flex min-h-10 items-center justify-center rounded-control border-t border-pista text-[14px] font-semibold">
            Preferencias de avisos
          </Link>
        </div>
      )}
    </div>
  );
}
