"use client";

import { useEffect, useId, useRef, useState } from "react";
import { cerrarSesion } from "@/app/acciones/sesion";
import { Cemi } from "@/components/Cemi";

type Tema = "claro" | "oscuro" | "auto";
const TEMAS: { valor: Tema; etiqueta: string }[] = [
  { valor: "claro", etiqueta: "Claro" },
  { valor: "oscuro", etiqueta: "Oscuro" },
  { valor: "auto", etiqueta: "Automático" },
];
const leerTema = (): Tema => {
  const t = document.documentElement.dataset.theme;
  return t === "claro" || t === "oscuro" ? t : "auto";
};
/** Guarda el tema en una cookie (la lee el servidor al pintar) y lo aplica ya, sin recargar (D-41). */
function aplicarTema(t: Tema) {
  if (t === "auto") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = t;
  document.cookie = `tema=${t}; path=/; max-age=31536000; samesite=lax`;
}

/** Inicial del nombre para el ícono de perfil («Andrea Molina» → «A»). */
export function inicialDe(nombre: string): string {
  const letra = nombre.trim().charAt(0);
  return letra ? letra.toLocaleUpperCase("es-CO") : "?";
}

/**
 * Menú de perfil (D-26): Cemi compacto sosteniendo el ícono de perfil (círculo con la inicial).
 * Al pasar el mouse o con foco de teclado, Cemi se inclina y crece un poco (200 ms; se apaga con
 * prefers-reduced-motion). Al tocarlo abre un menú con el nombre, el rol y «Cerrar sesión»
 * (misma acción de antes, solo este dispositivo). Se cierra con Esc, clic fuera o al elegir.
 */
export function MenuPerfil({
  nombre,
  rol,
  abrirHacia = "abajo",
  enlaceNotificaciones,
}: {
  nombre: string;
  rol: string;
  abrirHacia?: "abajo" | "arriba";
  /** Página de preferencias de avisos (D-45). */
  enlaceNotificaciones?: string;
}) {
  const [abierto, setAbierto] = useState(false);
  const [tema, setTema] = useState<Tema>("auto");
  const contenedor = useRef<HTMLDivElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const primerItem = useRef<HTMLButtonElement>(null);
  const idMenu = useId();

  useEffect(() => {
    if (!abierto) return;
    primerItem.current?.focus();
    const alClic = (e: MouseEvent | TouchEvent) => {
      if (contenedor.current && !contenedor.current.contains(e.target as Node)) setAbierto(false);
    };
    const alTecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAbierto(false);
        boton.current?.focus();
      }
    };
    document.addEventListener("mousedown", alClic);
    document.addEventListener("touchstart", alClic);
    document.addEventListener("keydown", alTecla);
    return () => {
      document.removeEventListener("mousedown", alClic);
      document.removeEventListener("touchstart", alClic);
      document.removeEventListener("keydown", alTecla);
    };
  }, [abierto]);

  return (
    <div
      ref={contenedor}
      className="relative"
      // Si el foco sale del menú (p. ej. con Tab), se cierra (D1 de QA_B12).
      onBlur={(e) => {
        if (abierto && !contenedor.current?.contains(e.relatedTarget as Node | null)) setAbierto(false);
      }}
    >
      <button
        ref={boton}
        type="button"
        aria-label="Abrir menú de perfil"
        aria-haspopup="menu"
        aria-expanded={abierto}
        aria-controls={idMenu}
        onClick={() => {
          setTema(leerTema());
          setAbierto((a) => !a);
        }}
        className="group flex size-12 items-center justify-center rounded-full outline-offset-2 hover:bg-fondo focus-visible:bg-fondo"
      >
        <span
          aria-hidden="true"
          className="relative block h-[46px] w-10 origin-bottom transition-transform duration-200 ease-out group-hover:-rotate-[8deg] group-hover:scale-110 group-focus-visible:-rotate-[8deg] group-focus-visible:scale-110 motion-reduce:transition-none motion-reduce:group-hover:rotate-0 motion-reduce:group-hover:scale-100 motion-reduce:group-focus-visible:rotate-0 motion-reduce:group-focus-visible:scale-100"
        >
          <Cemi estado="contento" tamano={40} decorativo className="block" />
          {/* Ícono de perfil que Cemi sostiene con las manos, sobre la franja */}
          <span className="absolute bottom-[7px] left-1/2 flex size-[22px] -translate-x-1/2 items-center justify-center rounded-full border-2 border-white bg-azul text-[12px] font-bold leading-none text-white shadow-sm">
            {inicialDe(nombre)}
          </span>
        </span>
      </button>
      {abierto && (
        <div
          id={idMenu}
          role="menu"
          aria-label="Menú de perfil"
          className={`absolute z-30 w-64 rounded-tarjeta border border-borde bg-superficie p-2 shadow-lg ${abrirHacia === "abajo" ? "right-0 top-full mt-2" : "bottom-full left-0 mb-2"}`}
        >
          <div className="flex items-center gap-3 px-2 pb-2 pt-1" role="none">
            <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-azul text-base font-bold text-white">
              {inicialDe(nombre)}
            </span>
            <span className="min-w-0">
              <span className="block truncate font-semibold">{nombre}</span>
              <span className="block text-sm text-texto-2">{rol}</span>
            </span>
          </div>
          <div role="group" aria-label="Tema" className="border-t border-pista px-2 py-2">
            <span className="mb-1.5 block text-sm font-semibold text-texto-2">Tema</span>
            <div className="grid grid-cols-3 gap-1 rounded-control bg-fondo p-1">
              {TEMAS.map((t) => (
                <button
                  key={t.valor}
                  type="button"
                  role="menuitemradio"
                  aria-checked={tema === t.valor}
                  onClick={() => {
                    aplicarTema(t.valor);
                    setTema(t.valor);
                  }}
                  className={`min-h-10 rounded-[9px] px-1 text-[13px] font-semibold ${tema === t.valor ? "bg-superficie text-tinta shadow-sm" : "text-texto-2 hover:text-tinta"}`}
                >
                  {t.etiqueta}
                </button>
              ))}
            </div>
          </div>
          {enlaceNotificaciones && (
            <a role="menuitem" href={enlaceNotificaciones} className="flex min-h-11 items-center gap-2 rounded-control border-t border-pista px-2 text-[15px] font-semibold text-tinta no-underline hover:bg-fondo hover:text-tinta">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 20a2 2 0 0 0 4 0" />
              </svg>
              Avisos de Cemi
            </a>
          )}
          <form action={cerrarSesion} role="none" className="border-t border-pista pt-1">
            <button
              ref={primerItem}
              type="submit"
              role="menuitem"
              className="flex min-h-11 w-full items-center gap-2 rounded-control px-2 text-left text-[15px] font-semibold text-tinta hover:bg-fondo focus-visible:bg-fondo"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" />
              </svg>
              Cerrar sesión
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
