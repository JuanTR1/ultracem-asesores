"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { intensidadMapa } from "@/lib/calculos/mapa";
import type { ColorSemaforo, EstadoZona } from "@/lib/calculos/participacion";
import { formatoPorcentaje, formatoToneladas } from "@/lib/formato";
import { DEPARTAMENTOS, RECUADRO_SAP, VISTA_CARIBE, VISTA_PAIS } from "@/lib/geo/colombia";

export type ZonaMapa = {
  codigo: string;
  nombre: string;
  participacion: number | null;
  objetivo: number | null;
  oportunidadT: number;
  estado: EstadoZona;
  semaforo: ColorSemaforo;
};

/**
 * Posición de la etiqueta de cada zona con asesores (unidades de la proyección de colombia.ts),
 * ajustada a mano para que no se pisen en la vista del Caribe (D-42).
 */
const ETIQUETA: Record<string, [number, number]> = {
  ATL: [146, 50],
  MAG: [214, 88],
  CES: [248, 138],
  SUC: [140, 126],
  COR: [110, 184],
  BOL: [196, 198],
};
const GRIS = "var(--pista)";
const GRIS_BORDE = "var(--borde-fuerte)";

const RELLENO: Record<ColorSemaforo, string> = {
  verde: "var(--ok-relleno, #2E9E4F)",
  amarillo: "var(--riesgo-relleno, #F29D0B)",
  rojo: "var(--critico-relleno, #D93025)",
  sin_dato: "#9AA3AF",
};
const ICONO: Record<ColorSemaforo, string> = { verde: "✓", amarillo: "⚠", rojo: "✕", sin_dato: "−" };
const NOMBRE_SEMAFORO: Record<ColorSemaforo, string> = {
  verde: "en el objetivo o por encima",
  amarillo: "cerca del objetivo",
  rojo: "lejos del objetivo",
  sin_dato: "sin dato",
};
const CORTO: Record<string, string> = { ATL: "Atlántico", MAG: "Magdalena", CES: "Cesar", BOL: "Bolívar", SUC: "Sucre", COR: "Córdoba" };

function descripcion(z: ZonaMapa) {
  return `${z.nombre}: participación ${formatoPorcentaje(z.participacion, 1)} frente a un objetivo de ${formatoPorcentaje(z.objetivo, 0)}, ${NOMBRE_SEMAFORO[z.semaforo]}. Faltan ${formatoToneladas(z.oportunidadT)}. ${z.estado}. Abre su detalle de municipios.`;
}

/**
 * Mapa de calor de Colombia (D-29, D-42). Los departamentos con asesores llevan el semáforo D-14
 * (ícono, tooltip y clic a municipios); el resto va en gris como «Potenciales». La vista inicial se
 * enfoca en el Caribe para que se lea en el celular; «Ver todo el país» muestra los 33.
 */
export function MapaZonas({ zonas }: { zonas: ZonaMapa[] }) {
  const router = useRouter();
  const [activa, setActiva] = useState<string | null>(null);
  const [gris, setGris] = useState<string | null>(null);
  const [pais, setPais] = useState(false);
  const ultimoPuntero = useRef<string>("mouse");
  const porCodigo = new Map(zonas.map((z) => [z.codigo, z]));
  const sel = zonas.find((z) => z.codigo === activa) ?? null;
  const potencial = DEPARTAMENTOS.find((d) => d.codigo === gris) ?? null;

  if (zonas.length === 0) return <p className="text-texto-2">No hay zonas para mostrar en el mapa.</p>;

  const abrir = (codigo: string) => router.push(`/supervisor/zonas/${codigo}`);
  const tocar = (codigo: string) => {
    // En pantallas táctiles el primer toque muestra el detalle y el segundo abre la zona.
    if (ultimoPuntero.current === "touch" && activa !== codigo) setActiva(codigo);
    else abrir(codigo);
  };

  const vb = pais ? VISTA_PAIS : VISTA_CARIBE;
  const e = vb[2] / 240; // escala de las etiquetas: se leen igual en las dos vistas
  const pct = (x: number, y: number) => ({
    left: `${Math.min(78, Math.max(22, ((x - vb[0]) / vb[2]) * 100))}%`,
    top: `${Math.min(78, Math.max(0, ((y - vb[1]) / vb[3]) * 100))}%`,
  });
  const posSel = sel ? (ETIQUETA[sel.codigo] ?? DEPARTAMENTOS.find((d) => d.codigo === sel.codigo)?.centro ?? null) : null;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setPais((v) => !v)}
          aria-pressed={pais}
          className="inline-flex min-h-11 items-center rounded-control border border-borde-fuerte bg-superficie px-3 text-[14px] font-semibold"
        >
          {pais ? "Enfocar el Caribe" : "Ver todo el país"}
        </button>
      </div>
      <div
        className="relative mx-auto w-full max-w-[520px]"
        onMouseLeave={() => {
          setActiva(null);
          setGris(null);
        }}
      >
        <svg viewBox={vb.join(" ")} className="h-auto w-full" role="group" aria-label={pais ? "Mapa de calor de Colombia por departamento" : "Mapa de calor de las zonas del Caribe"}>
          <rect x={vb[0]} y={vb[1]} width={vb[2]} height={vb[3]} rx={10 * e} fill="var(--fondo)" />
          <text x={pais ? 14 : vb[0] + 10 * e} y={pais ? 126 : vb[1] + 18 * e} className="fill-texto-2" fontSize={11 * e} fontStyle="italic">
            Mar Caribe
          </text>
          {DEPARTAMENTOS.map((dep) => {
            const z = porCodigo.get(dep.codigo);
            if (!z)
              // Sin asesores asignados: gris, «Potenciales» (aunque tenga ventas nacionales).
              return (
                <path
                  key={dep.codigo}
                  d={dep.d}
                  fill={GRIS}
                  stroke={GRIS_BORDE}
                  strokeWidth={0.8 * e}
                  strokeLinejoin="round"
                  role="img"
                  aria-label={`${dep.nombre}: potenciales, sin asesores asignados`}
                  onMouseEnter={() => setGris(dep.codigo)}
                  onPointerDown={() => {
                    setActiva(null);
                    setGris(dep.codigo);
                  }}
                />
              );
            const op = intensidadMapa(z.participacion, z.objetivo, z.semaforo);
            const activo = activa === z.codigo;
            return (
              <g
                key={dep.codigo}
                role="link"
                tabIndex={0}
                aria-label={descripcion(z)}
                className="cursor-pointer outline-none [&:focus-visible>path]:stroke-azul"
                onPointerDown={(ev) => (ultimoPuntero.current = ev.pointerType)}
                onMouseEnter={() => {
                  setActiva(z.codigo);
                  setGris(null);
                }}
                onFocus={() => setActiva(z.codigo)}
                onBlur={() => setActiva((a) => (a === z.codigo ? null : a))}
                onClick={() => tocar(z.codigo)}
                onKeyDown={(ev) => {
                  if (ev.key === "Enter" || ev.key === " ") {
                    ev.preventDefault();
                    abrir(z.codigo);
                  }
                }}
              >
                <path d={dep.d} fill={RELLENO[z.semaforo]} fillOpacity={op} stroke={activo ? "var(--tinta)" : "#FFFFFF"} strokeWidth={(activo ? 2.2 : 1.2) * e} strokeLinejoin="round" />
              </g>
            );
          })}
          {pais && (
            <g aria-hidden="true">
              <rect x={RECUADRO_SAP.x} y={RECUADRO_SAP.y} width={RECUADRO_SAP.ancho} height={RECUADRO_SAP.alto} rx="4" fill="none" stroke={GRIS_BORDE} strokeDasharray="3 2" />
              <text x={RECUADRO_SAP.x + 4} y={RECUADRO_SAP.y + RECUADRO_SAP.alto - 4} fontSize="7" className="fill-texto-2">
                San Andrés
              </text>
            </g>
          )}
          {/* Etiquetas de las zonas con asesores, encima de todo y sin captar el puntero */}
          {zonas.map((z) => {
            const pos = ETIQUETA[z.codigo] ?? DEPARTAMENTOS.find((d) => d.codigo === z.codigo)?.centro;
            if (!pos) return null;
            const [x, y] = pos;
            if (pais)
              // En la vista del país solo el ícono (la etiqueta completa taparía el Caribe).
              return (
                <g key={`e-${z.codigo}`} pointerEvents="none" aria-hidden="true">
                  <circle cx={x} cy={y} r={7} fill="#FFFFFF" stroke="#14213D" strokeOpacity="0.25" />
                  <text x={x} y={y + 3.4} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#14213D">
                    {ICONO[z.semaforo]}
                  </text>
                </g>
              );
            const texto = `${ICONO[z.semaforo]} ${CORTO[z.codigo] ?? z.nombre}`;
            const ancho = (Math.max(texto.length, 6) * 5.6 + 8) * e;
            return (
              <g key={`e-${z.codigo}`} pointerEvents="none" aria-hidden="true">
                <rect x={x - ancho / 2} y={y - 14 * e} width={ancho} height={27 * e} rx={5 * e} fill="#FFFFFF" fillOpacity="0.94" stroke="#14213D" strokeOpacity="0.15" strokeWidth={0.6 * e} />
                <text x={x} y={y - 2.5 * e} textAnchor="middle" fontSize={9.6 * e} fontWeight="700" fill="#14213D">
                  {texto}
                </text>
                <text x={x} y={y + 9 * e} textAnchor="middle" fontSize={9 * e} fill="#14213D">
                  {formatoPorcentaje(z.participacion, 1)}
                </text>
              </g>
            );
          })}
          <text x={vb[0] + vb[2] - 6 * e} y={vb[1] + vb[3] - 6 * e} textAnchor="end" fontSize={7.5 * e} className="fill-texto-2">
            Mapa: Natural Earth
          </text>
        </svg>
        {sel && posSel && (
          <div role="tooltip" className="pointer-events-none absolute z-10 w-[210px] -translate-x-1/2 translate-y-6 rounded-control border border-borde bg-superficie p-3 text-sm shadow-lg" style={pct(posSel[0], posSel[1])}>
            <p className="font-bold">
              {ICONO[sel.semaforo]} {sel.nombre}
            </p>
            <p className="tabular-nums">
              Participación <strong>{formatoPorcentaje(sel.participacion, 1)}</strong>
            </p>
            <p className="tabular-nums">Objetivo {formatoPorcentaje(sel.objetivo, 0)}</p>
            <p className="tabular-nums">Faltan {formatoToneladas(sel.oportunidadT)}</p>
            <p>
              Estado: <strong>{sel.estado}</strong>
            </p>
            <p className="mt-1 text-texto-2">Clic (o un segundo toque) para ver municipios</p>
          </div>
        )}
        {!sel && potencial && (
          <div role="tooltip" className="pointer-events-none absolute z-10 w-[190px] -translate-x-1/2 translate-y-3 rounded-control border border-borde bg-superficie p-2.5 text-sm shadow-lg" style={pct(potencial.centro[0], potencial.centro[1])}>
            <p className="font-bold">{potencial.nombre}</p>
            <p className="text-texto-2">Potenciales · aún sin asesores asignados</p>
          </div>
        )}
      </div>
      <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm" aria-label="Leyenda del mapa">
        <li className="flex items-center gap-1.5">
          <span aria-hidden="true" className="inline-block size-3.5 rounded-sm" style={{ background: RELLENO.verde }} /> ✓ En el objetivo o por encima
        </li>
        <li className="flex items-center gap-1.5">
          <span aria-hidden="true" className="inline-block size-3.5 rounded-sm" style={{ background: RELLENO.amarillo }} /> ⚠ Cerca (80 % del objetivo o más)
        </li>
        <li className="flex items-center gap-1.5">
          <span aria-hidden="true" className="inline-block size-3.5 rounded-sm" style={{ background: RELLENO.rojo }} /> ✕ Lejos del objetivo
        </li>
        <li className="flex items-center gap-1.5">
          <span aria-hidden="true" className="inline-block size-3.5 rounded-sm border border-borde-fuerte" style={{ background: GRIS }} /> − Potenciales (sin asesores)
        </li>
        <li className="w-full text-center text-texto-2">Color más intenso = más lejos del objetivo (en rojo) o más por encima (en verde). Mapa: Natural Earth.</li>
      </ul>
    </div>
  );
}
