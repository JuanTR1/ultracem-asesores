import { formatoNumero } from "@/lib/formato";
import type { Grafico } from "@/lib/chat/tipos";

/**
 * Gráfico del chat (D-50) en SVG, con datos que arma el servidor. Barras horizontales para
 * comparar nombres; línea para la serie por mes. Usa los colores del tema (claro y oscuro).
 */
export function GraficoChat({ g, animar = false }: { g: Grafico; animar?: boolean }) {
  const max = Math.max(...g.puntos.map((p) => p.valor), 1);
  const resumen = g.puntos.map((p) => `${p.etiqueta}: ${formatoNumero(p.valor)} ${g.unidad}`).join("; ");
  return (
    <figure className="mt-2 rounded-control border border-borde bg-fondo p-2.5">
      <figcaption className="mb-1.5 text-[13px] font-semibold text-texto-2">{g.titulo}</figcaption>
      {g.tipo === "linea" ? <Linea g={g} max={max} resumen={resumen} animar={animar} /> : <Barras g={g} max={max} resumen={resumen} animar={animar} />}
    </figure>
  );
}

// Con `animar` (D-51) la línea se traza y los puntos y barras aparecen en orden; sin él, estado final.
function Barras({ g, max, resumen, animar }: { g: Grafico; max: number; resumen: string; animar: boolean }) {
  const fila = 22;
  const alto = g.puntos.length * fila;
  return (
    <svg viewBox={`0 0 300 ${alto}`} className="block h-auto w-full" role="img" aria-label={resumen}>
      {g.puntos.map((p, i) => {
        const ancho = Math.max(2, (p.valor / max) * 150);
        const y = i * fila;
        return (
          <g key={`${p.etiqueta}-${i}`}>
            <text x={0} y={y + 14} className="fill-tinta" fontSize={11}>
              {p.etiqueta.length > 18 ? `${p.etiqueta.slice(0, 17)}…` : p.etiqueta}
            </text>
            <rect x={112} y={y + 4} width={ancho} height={13} rx={3} className={`fill-azul ${animar ? "chat-barra" : ""}`} style={animar ? { animationDelay: `${i * 0.08}s` } : undefined} />
            <text x={112 + ancho + 4} y={y + 14} className={`fill-texto-2 ${animar ? "chat-palabra" : ""}`} style={animar ? { animationDelay: `${0.4 + i * 0.08}s` } : undefined} fontSize={10.5}>
              {formatoNumero(p.valor)} {g.unidad}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function Linea({ g, max, resumen, animar }: { g: Grafico; max: number; resumen: string; animar: boolean }) {
  const w = 300;
  const h = 140;
  const izq = 8;
  const der = 8;
  const arriba = 18;
  const abajo = 22;
  const n = g.puntos.length;
  const x = (i: number) => izq + (n === 1 ? (w - izq - der) / 2 : (i * (w - izq - der)) / (n - 1));
  const y = (v: number) => arriba + (1 - v / max) * (h - arriba - abajo);
  const camino = g.puntos.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.valor).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="block h-auto w-full" role="img" aria-label={resumen}>
      <line x1={izq} x2={w - der} y1={h - abajo} y2={h - abajo} className="stroke-borde" strokeWidth={1} />
      <path d={camino} fill="none" className={`stroke-azul ${animar ? "chat-traza" : ""}`} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
      {g.puntos.map((p, i) => (
        <g key={`${p.etiqueta}-${i}`} className={animar ? "chat-punto" : undefined} style={animar ? { animationDelay: `${0.25 + (i * 1.2) / Math.max(1, n - 1)}s` } : undefined}>
          <circle cx={x(i)} cy={y(p.valor)} r={3.5} className="fill-amarillo stroke-azul" strokeWidth={1.5} />
          <text x={x(i)} y={y(p.valor) - 7} textAnchor="middle" className="fill-texto-2" fontSize={9}>
            {formatoNumero(p.valor)}
          </text>
          <text x={x(i)} y={h - 7} textAnchor="middle" className="fill-tinta" fontSize={10.5}>
            {p.etiqueta}
          </text>
        </g>
      ))}
    </svg>
  );
}
