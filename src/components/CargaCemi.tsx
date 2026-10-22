"use client";

import { useEffect, useId, useState } from "react";
import { Cemi } from "@/components/Cemi";

/**
 * Cargas con Cemi (D-38; propuesta en docs/diseno/propuesta-animaciones/carga.html).
 * 1 · Carretilla en camino: carga de páginas y secciones.
 * 2 · Mezcla en el trompo: la tarea del día (la IA tarda 5–10 s).
 * 3 · Pila de bultos: acciones que guardan o calculan (versión botón).
 * Tamaños: completo (200 px de ancho), compacto (56 px de alto) y botón (40 px de alto).
 * El texto cambia cada 2,5 s y a los 8 s aparece un aviso tranquilizador. Con movimiento
 * reducido se ve la escena quieta (estado final) con el texto.
 */
export type VarianteCarga = 1 | 2 | 3;
export type TamanoCarga = "completo" | "compacto" | "boton";

const MENSAJES: Record<VarianteCarga, string[]> = {
  1: ["Llevando tus datos…", "Cargando la información…", "Ya casi llegamos…"],
  2: ["Preparando tu tarea del día…", "Revisando a qué clientes ir hoy…", "Mezclando tus datos…"],
  3: ["Guardando…", "Sumando tus números…", "Ya casi…"],
};
const AZUL = "#0B4A94";
const AMARILLO = "#FFC20E";
const AMARILLO_BORDE = "#E5A800";
const GRIS = "#6B7178";

function Bulto({ x, y, clase }: { x: number; y: number; clase: string }) {
  return (
    <g className={clase}>
      <g transform={`translate(${x} ${y})`}>
        <rect width="52" height="26" rx="7" fill="#fff" stroke={AZUL} strokeWidth="2.5" />
        <rect x="1.5" y="9" width="49" height="8" fill={AZUL} />
      </g>
    </g>
  );
}

function Escena({ variante, recorte }: { variante: VarianteCarga; recorte: string }) {
  const suelo = <rect x="0" y="156" width="222" height="4" rx="2" fill="var(--carga-suelo)" />;
  if (variante === 1)
    return (
      <>
        {suelo}
        <clipPath id={recorte}>
          <rect x="0" y="150" width="222" height="20" />
        </clipPath>
        <g clipPath={`url(#${recorte})`}>
          <g className="carga-rayas">
            {Array.from({ length: 12 }, (_, i) => (
              <rect key={i} x={i * 24} y="161" width="12" height="3" rx="1.5" fill="var(--carga-suelo)" />
            ))}
          </g>
        </g>
        <ellipse className="carga-polvo carga-tb" cx="200" cy="150" rx="6" ry="4" fill="#C9CED5" />
        <ellipse className="carga-polvo b carga-tb" cx="200" cy="150" rx="6" ry="4" fill="#C9CED5" />
        <g className="carga-paso">
          <Cemi estado="contento" tamano={100} x={2} y={48} decorativo marca={false} />
          <path d="M96,110 L124,118" stroke={GRIS} strokeWidth="4" strokeLinecap="round" />
          <g transform="translate(118 108)">
            <path d="M0,4 L72,4 L60,32 L12,32 Z" fill={AMARILLO} stroke={AMARILLO_BORDE} strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M8,6 Q36,-8 64,6 Z" fill="#9AA1A9" />
            <path d="M24,32 L18,48" stroke={GRIS} strokeWidth="4" strokeLinecap="round" />
          </g>
          <g className="carga-gira carga-tb">
            <circle cx="172" cy="146" r="10" fill="#2B2F36" />
            <path d="M172,138 V154 M164,146 H180" stroke="#9AA1A9" strokeWidth="2.5" />
          </g>
        </g>
      </>
    );
  if (variante === 2)
    return (
      <>
        {suelo}
        <rect x="150" y="142" width="20" height="14" fill={GRIS} />
        <path d="M120,130 L108,142" stroke={GRIS} strokeWidth="5" strokeLinecap="round" />
        <circle cx="106" cy="146" r="3" fill="#9AA1A9" className="carga-gota" />
        <circle cx="106" cy="146" r="2.4" fill="#9AA1A9" className="carga-gota b" />
        <circle cx="162" cy="104" r="44" fill={AMARILLO} stroke={AMARILLO_BORDE} strokeWidth="4" />
        <g className="carga-trompo carga-tb">
          <path
            d="M162,104 a4,4 0 0 1 8,0 a8,8 0 0 1 -16,0 a12,12 0 0 1 24,0 a16,16 0 0 1 -32,0 a20,20 0 0 1 40,0 a24,24 0 0 1 -48,0"
            fill="none"
            stroke={AZUL}
            strokeWidth="5"
            strokeLinecap="round"
          />
        </g>
        <circle cx="162" cy="104" r="44" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="2" />
        <g className="carga-balanceo">
          <Cemi estado="atento" tamano={100} x={0} y={48} decorativo marca={false} />
        </g>
      </>
    );
  return (
    <>
      {suelo}
      <Bulto x={112} y={130} clase="carga-bulto" />
      <Bulto x={166} y={130} clase="carga-bulto b2" />
      <Bulto x={139} y={104} clase="carga-bulto b3" />
      <g className="carga-salta">
        <Cemi estado="feliz" tamano={100} x={2} y={48} decorativo marca={false} />
      </g>
    </>
  );
}

export function CargaCemi({
  variante = 1,
  tamano = "completo",
  mensajes,
  sobre = "claro",
  className = "",
}: {
  variante?: VarianteCarga;
  tamano?: TamanoCarga;
  mensajes?: string[];
  /** Fondo sobre el que va: claro (páginas) o azul (tarjeta azul o botón azul). */
  sobre?: "claro" | "azul";
  className?: string;
}) {
  const lista = mensajes?.length ? mensajes : MENSAJES[variante];
  const [i, setI] = useState(0);
  const [larga, setLarga] = useState(false);
  const recorte = `carga-${useId().replace(/:/g, "")}`;
  useEffect(() => {
    const rota = lista.length > 1 ? setInterval(() => setI((x) => (x + 1) % lista.length), 2500) : undefined;
    const aviso = setTimeout(() => setLarga(true), 8000);
    return () => {
      if (rota) clearInterval(rota);
      clearTimeout(aviso);
    };
  }, [lista.length]);

  const vars = (sobre === "azul"
    ? { "--carga-suelo": "rgba(255,255,255,.32)", "--carga-txt2": "#DCE7F5" }
    : { "--carga-suelo": "#C9CED5", "--carga-txt2": "var(--texto-2)" }) as React.CSSProperties;
  const svg = (alto: string) => (
    <svg viewBox="0 42 222 122" className={`block shrink-0 overflow-visible ${alto}`} aria-hidden="true" focusable="false">
      <Escena variante={variante} recorte={recorte} />
    </svg>
  );
  const msg = (
    <span key={i} className="carga-msg inline-block" aria-hidden="true">
      {lista[i % lista.length]}
    </span>
  );
  const sr = <span className="sr-only">Cargando, un momento.</span>;

  if (tamano === "boton")
    return (
      <span role="status" aria-live="polite" aria-busy="true" style={vars} className={`inline-flex items-center justify-center gap-2 ${className}`}>
        {svg("h-10 w-auto")}
        {msg}
        {sr}
      </span>
    );
  if (tamano === "compacto")
    return (
      <div role="status" aria-live="polite" aria-busy="true" style={vars} className={`flex min-h-16 items-center gap-3 ${className}`}>
        {svg("h-14 w-auto")}
        <div className="min-w-0">
          <p className="font-bold">{msg}</p>
          {sr}
          {larga && <p className="mt-0.5 text-[13px] text-[var(--carga-txt2)]">Tarda un poco más de lo normal. Seguimos en eso.</p>}
        </div>
      </div>
    );
  return (
    <div role="status" aria-live="polite" aria-busy="true" style={vars} className={`mx-auto flex max-w-[300px] flex-col items-center gap-1.5 py-6 text-center ${className}`}>
      {svg("h-auto w-[200px]")}
      <p className="min-h-[1.4em] font-titulo text-[20px] font-bold">{msg}</p>
      {sr}
      {larga && <p className="text-[15px] text-[var(--carga-txt2)]">Está tardando un poco más de lo normal. Seguimos en eso; no hace falta que recargues.</p>}
    </div>
  );
}
