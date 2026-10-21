/**
 * Semáforo accesible: siempre color + icono + palabra (manual §4.3 y RF-S1).
 * Verde/ámbar/rojo se usan SOLO aquí. «Sin dato» va en gris.
 */
import type { EstadoAsesor } from "@/lib/calculos/asesor";
import type { ColorCliente } from "@/lib/calculos/cliente";
import type { ColorSemaforo } from "@/lib/calculos/participacion";

export type Tono = "ok" | "riesgo" | "critico" | "neutro";

const ESTILO: Record<Tono, string> = {
  ok: "bg-ok-fondo text-ok-texto",
  riesgo: "bg-riesgo-fondo text-riesgo-texto",
  critico: "bg-critico-fondo text-critico-texto",
  neutro: "bg-pista text-texto-2",
};

function Icono({ tono }: { tono: Tono }) {
  const p = { width: 14, height: 14, viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  if (tono === "ok") return <svg {...p}><path d="M3 8.5l3 3 7-7" /></svg>;
  if (tono === "riesgo") return <svg {...p}><path d="M8 2.5l6 11H2z" /><path d="M8 7v2.5M8 11.5v.01" /></svg>;
  if (tono === "critico") return <svg {...p}><circle cx="8" cy="8" r="6" /><path d="M5.8 5.8l4.4 4.4M10.2 5.8l-4.4 4.4" /></svg>;
  return <svg {...p}><path d="M4 8h8" /></svg>;
}

export function Insignia({ tono, texto, titulo }: { tono: Tono; texto: string; titulo?: string }) {
  return (
    <span
      title={titulo}
      className={`inline-flex min-h-7 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${ESTILO[tono]}`}
    >
      <Icono tono={tono} />
      {texto}
    </span>
  );
}

const PARTICIPACION: Record<ColorSemaforo, [Tono, string]> = {
  verde: ["ok", "Verde"],
  amarillo: ["riesgo", "Amarillo"],
  rojo: ["critico", "Rojo"],
  sin_dato: ["neutro", "Sin dato"],
};
/** Semáforo de participación (nación, departamento, municipio). */
export function SemaforoParticipacion({ color, titulo }: { color: ColorSemaforo; titulo?: string }) {
  const [tono, texto] = PARTICIPACION[color];
  return <Insignia tono={tono} texto={texto} titulo={titulo} />;
}

const ASESOR: Record<EstadoAsesor, [Tono, string]> = {
  cumple: ["ok", "Cumple"],
  en_riesgo: ["riesgo", "En riesgo"],
  critico: ["critico", "Crítico"],
  sin_dato: ["neutro", "Sin dato"],
};
/** Estado del asesor: Cumple / En riesgo / Crítico. */
export function SemaforoAsesor({ estado }: { estado: EstadoAsesor }) {
  const [tono, texto] = ASESOR[estado];
  return <Insignia tono={tono} texto={texto} />;
}

/** Color del cliente; los potenciales no tienen color. */
export function SemaforoCliente({ color }: { color: ColorCliente | null }) {
  if (color === null) return <Insignia tono="neutro" texto="Potencial" />;
  const [tono, texto] = PARTICIPACION[color];
  return <Insignia tono={tono} texto={texto} />;
}
