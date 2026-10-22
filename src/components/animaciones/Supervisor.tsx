/**
 * Animaciones del supervisor (D-39): columnas en encofrado (#16) y podio de bloques (#15).
 * Sin estado: se animan con CSS al cargar y con movimiento reducido quedan en su estado final.
 */
import { alturaColumna, nombreCorto } from "@/lib/animaciones";
import { formatoPorcentaje } from "@/lib/formato";
import { CascoIcono } from "./Escenas";

export type ColumnaZona = { nombre: string; cumplimiento: number | null };

const estado = (c: number | null) => (c === null ? "sin" : c >= 1 ? "ok" : c >= 0.8 ? "riesgo" : "critico");
const COLOR = { ok: "#2E9E4F", riesgo: "#F29D0B", critico: "#D93025", sin: "#9AA1A9" } as const;
const TEXTO = { ok: "var(--ok-texto)", riesgo: "var(--riesgo-texto)", critico: "var(--critico-texto)", sin: "var(--texto-2)" } as const;
const ETIQUETA = { ok: "✓ Cumple", riesgo: "⚠ En riesgo", critico: "✕ Crítico", sin: "− Sin dato" } as const;

/**
 * #16 Cumplimiento de la meta de los asesores por departamento: el concreto sube dentro del
 * encofrado hasta el % de cada zona y luego se retira la formaleta. La línea azul es la meta.
 */
export function ColumnasZonas({ zonas }: { zonas: ColumnaZona[] }) {
  const ancho = 40;
  const paso = 58;
  const base = 150;
  const meta = 100; // px que mide el 100 %
  const W = 24 + zonas.length * paso + 56; // margen derecho para la etiqueta «Meta 100 %»
  return (
    <svg
      viewBox={`0 0 ${W} 196`}
      className="block h-auto w-full max-w-[560px]"
      role="img"
      aria-label={`Cumplimiento por zona: ${zonas.map((z) => `${z.nombre} ${formatoPorcentaje(z.cumplimiento, 0)}, ${ETIQUETA[estado(z.cumplimiento)].slice(2)}`).join("; ")}`}
    >
      {zonas.map((z, i) => {
        const e = estado(z.cumplimiento);
        const h = Math.max(2, alturaColumna(z.cumplimiento, meta));
        const x = 20 + i * paso;
        const y = base - h;
        const tablas = [];
        for (let yy = y + 12; yy < base; yy += 12) tablas.push(<path key={yy} d={`M${x - 4},${yy} H${x + ancho + 4}`} stroke="#B07A3E" strokeWidth="1" opacity=".6" />);
        return (
          <g key={z.nombre}>
            <g className="an-encofrado" style={{ animationDelay: `${i * 0.08}s` }}>
              <rect x={x - 5} y={y - 4} width={ancho + 10} height={h + 4} fill="none" stroke="#B07A3E" strokeWidth="3" />
              {tablas}
            </g>
            <g className="an-columna an-tb-b" style={{ animationDelay: `${0.1 + i * 0.08}s` }}>
              <rect x={x} y={y} width={ancho} height={h} fill="#A4ABB3" />
              <rect x={x} y={y} width={ancho} height="6" fill={COLOR[e]} />
            </g>
            <text className="an-etiqueta" style={{ animationDelay: `${0.8 + i * 0.08}s` }} x={x + ancho / 2} y={y - 8} textAnchor="middle" fontWeight="800" fontSize="14" fill="var(--tinta)">
              {formatoPorcentaje(z.cumplimiento, 0)}
            </text>
            <text x={x + ancho / 2} y={base + 16} textAnchor="middle" fontWeight="700" fontSize="11" fill="var(--tinta)">
              {z.nombre}
            </text>
            <text x={x + ancho / 2} y={base + 31} textAnchor="middle" fontWeight="600" fontSize="10" fill={TEXTO[e]}>
              {ETIQUETA[e]}
            </text>
          </g>
        );
      })}
      <line x1="8" y1={base - meta} x2={W - 4} y2={base - meta} stroke="#0B4A94" strokeWidth="2" strokeDasharray="6 4" />
      <text x={W - 4} y={base - meta - 4} textAnchor="end" fontWeight="700" fontSize="10" fill="#0B4A94">
        Meta 100 %
      </text>
      <line x1="8" y1={base} x2={W - 4} y2={base} stroke="#9AA1A9" strokeWidth="2" />
    </svg>
  );
}

/** #15 Podio de bloques de concreto con el top 3 de un departamento (solo supervisor). */
export function Podio({ filas }: { filas: { nombre: string; tareas: number; puesto: number }[] }) {
  const top = [2, 1, 3].map((p) => filas.find((f) => f.puesto === p)).filter((f): f is NonNullable<typeof f> => Boolean(f));
  if (top.length < 3) return null;
  const alto: Record<number, string> = { 1: "h-[92px]", 2: "h-[66px]", 3: "h-[46px]" };
  const retraso: Record<number, number> = { 3: 0, 2: 0.2, 1: 0.4 };
  return (
    <div className="flex h-[176px] items-end justify-center gap-2" role="img" aria-label={`Podio: ${[1, 2, 3].map((p) => `${p}.º ${filas.find((f) => f.puesto === p)?.nombre}`).join(", ")}`}>
      {top.map((f) => (
        <div key={f.puesto} className="flex h-full max-w-[120px] flex-1 flex-col items-center justify-end">
          {f.puesto === 1 && (
            <span className="an-podio-casco" aria-hidden="true">
              <CascoIcono ancho={32} />
            </span>
          )}
          <span className="an-podio-nombre mb-1 text-center text-[13px] font-bold leading-tight" style={{ animationDelay: `${0.45 + retraso[f.puesto]}s` }} aria-hidden="true">
            {nombreCorto(f.nombre)}
            <span className="block font-semibold text-texto-2 tabular-nums">
              {f.tareas} {f.tareas === 1 ? "tarea" : "tareas"}
            </span>
          </span>
          <span
            aria-hidden="true"
            className={`an-podio-bloque grid w-full place-items-start justify-center rounded-t-lg pt-1.5 font-titulo text-2xl font-bold text-tinta ${alto[f.puesto]} ${f.puesto === 1 ? "shadow-[inset_0_5px_0_#FFC20E]" : ""}`}
            style={{ animationDelay: `${retraso[f.puesto]}s` }}
          >
            {f.puesto}
          </span>
        </div>
      ))}
    </div>
  );
}
