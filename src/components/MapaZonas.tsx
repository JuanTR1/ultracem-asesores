"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { intensidadMapa } from "@/lib/calculos/mapa";
import type { ColorSemaforo, EstadoZona } from "@/lib/calculos/participacion";
import { formatoPorcentaje, formatoToneladas } from "@/lib/formato";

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
 * Siluetas simplificadas de la región Caribe (viewBox 400 × 420), en su posición relativa real.
 * No es cartografía exacta: sirve para ubicar de un vistazo dónde va mejor y peor cada zona (D-29).
 */
const FORMAS: Record<string, { d: string; etiqueta: [number, number] }> = {
  ATL: { d: "150,28 175,18 188,30 186,58 176,78 160,74 148,55", etiqueta: [150, 4] },
  MAG: { d: "188,30 205,12 250,10 262,40 255,80 262,120 245,170 228,205 205,198 200,160 196,120 186,90 186,58", etiqueta: [222, 92] },
  CES: { d: "262,40 290,45 310,80 330,120 335,170 320,215 300,260 285,300 262,295 252,250 245,210 228,205 245,170 262,120 255,80", etiqueta: [292, 170] },
  BOL: { d: "148,55 160,74 176,78 186,90 196,120 200,160 205,198 228,205 245,210 252,250 262,295 250,330 225,360 205,400 180,405 175,360 165,320 150,280 155,240 150,200 140,160 138,120 132,85", etiqueta: [198, 300] },
  SUC: { d: "132,85 138,120 140,160 150,200 155,240 135,245 112,225 100,195 108,160 110,120", etiqueta: [122, 160] },
  COR: { d: "110,120 108,160 100,195 112,225 135,245 150,280 145,320 120,345 90,340 60,300 45,250 55,200 75,160 90,130", etiqueta: [98, 280] },
};

const RELLENO: Record<ColorSemaforo, string> = {
  verde: "var(--color-ok-relleno, #2E9E4F)",
  amarillo: "var(--color-riesgo-relleno, #F29D0B)",
  rojo: "var(--color-critico-relleno, #D93025)",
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

export function MapaZonas({ zonas }: { zonas: ZonaMapa[] }) {
  const router = useRouter();
  const [activa, setActiva] = useState<string | null>(null);
  const ultimoPuntero = useRef<string>("mouse");
  const enMapa = zonas.filter((z) => FORMAS[z.codigo]);
  const sel = enMapa.find((z) => z.codigo === activa) ?? null;

  if (enMapa.length === 0) return <p className="text-texto-2">No hay zonas para mostrar en el mapa.</p>;

  const abrir = (codigo: string) => router.push(`/supervisor/zonas/${codigo}`);
  const tocar = (codigo: string) => {
    // En pantallas táctiles el primer toque muestra el detalle y el segundo abre la zona.
    if (ultimoPuntero.current === "touch" && activa !== codigo) setActiva(codigo);
    else abrir(codigo);
  };

  const pos = sel ? FORMAS[sel.codigo].etiqueta : null;

  return (
    <div className="flex flex-col gap-3">
      <div className="relative mx-auto w-full max-w-[460px]" onMouseLeave={() => setActiva(null)}>
        <svg viewBox="0 0 400 420" className="h-auto w-full" role="group" aria-label="Mapa de calor de las zonas del Caribe">
          <rect x="0" y="0" width="400" height="420" rx="14" fill="var(--color-fondo, #F4F6FA)" />
          <text x="24" y="40" className="fill-texto-2" fontSize="13" fontStyle="italic">
            Mar Caribe
          </text>
          {enMapa.map((z) => {
            const f = FORMAS[z.codigo];
            const op = intensidadMapa(z.participacion, z.objetivo, z.semaforo);
            const activo = activa === z.codigo;
            return (
              <g
                key={z.codigo}
                role="link"
                tabIndex={0}
                aria-label={descripcion(z)}
                className="cursor-pointer outline-none [&:focus-visible>polygon]:stroke-azul [&:focus-visible>polygon]:[stroke-width:4]"
                onPointerDown={(e) => (ultimoPuntero.current = e.pointerType)}
                onMouseEnter={() => setActiva(z.codigo)}
                onFocus={() => setActiva(z.codigo)}
                onBlur={() => setActiva((a) => (a === z.codigo ? null : a))}
                onClick={() => tocar(z.codigo)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    abrir(z.codigo);
                  }
                }}
              >
                <polygon
                  points={f.d}
                  fill={RELLENO[z.semaforo]}
                  fillOpacity={op}
                  stroke={activo ? "var(--color-tinta, #14213D)" : "#FFFFFF"}
                  strokeWidth={activo ? 3 : 2}
                  strokeLinejoin="round"
                />
              </g>
            );
          })}
          {/* Etiquetas encima de todas las formas, sin captar el puntero */}
          {enMapa.map((z) => {
            const [x, y] = FORMAS[z.codigo].etiqueta;
            const texto = `${ICONO[z.semaforo]} ${CORTO[z.codigo] ?? z.nombre}`;
            const ancho = Math.max(texto.length, 6) * 8.6 + 12;
            return (
              <g key={`e-${z.codigo}`} pointerEvents="none" aria-hidden="true">
                <rect x={x - ancho / 2} y={y} width={ancho} height="42" rx="7" fill="#FFFFFF" fillOpacity="0.94" stroke="#14213D" strokeOpacity="0.15" />
                <text x={x} y={y + 18} textAnchor="middle" fontSize="15" fontWeight="700" fill="#14213D">
                  {texto}
                </text>
                <text x={x} y={y + 35} textAnchor="middle" fontSize="14" fill="#14213D">
                  {formatoPorcentaje(z.participacion, 1)}
                </text>
              </g>
            );
          })}
        </svg>
        {sel && pos && (
          <div
            role="tooltip"
            className="pointer-events-none absolute z-10 w-[210px] rounded-control border border-borde bg-superficie p-3 text-sm shadow-lg"
            style={{
              left: `${Math.min(78, Math.max(22, (pos[0] / 400) * 100))}%`,
              top: `${((pos[1] + 46) / 420) * 100}%`,
              transform: "translateX(-50%)",
            }}
          >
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
        <li className="w-full text-center text-texto-2">Color más intenso = más lejos del objetivo (en rojo) o más por encima (en verde).</li>
      </ul>
    </div>
  );
}
