/** Piezas visuales reutilizables según el diseño «Ultracem Asesores». */
import type { EstadoZona } from "@/lib/calculos/participacion";

export function Tarjeta({ children, className = "", ...rest }: React.HTMLAttributes<HTMLElement>) {
  return (
    <section {...rest} className={`rounded-tarjeta border border-borde bg-superficie p-4 lg:p-5 ${className}`}>
      {children}
    </section>
  );
}

/** Título de sección con frase de ayuda (criterio «se entiende sola»). */
export function EncabezadoSeccion({ id, titulo, ayuda, accion }: { id?: string; titulo: string; ayuda?: React.ReactNode; accion?: React.ReactNode }) {
  return (
    <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 id={id} className="font-texto text-xl font-bold">
          {titulo}
        </h2>
        {ayuda && <p className="mt-0.5 text-[15px] text-texto-2">{ayuda}</p>}
      </div>
      {accion}
    </div>
  );
}

/** Barra de progreso accesible. Azul para metas comerciales; amarillo para puntos. */
export function BarraProgreso({
  valor,
  etiqueta,
  color = "azul",
  alto = "h-2.5",
}: {
  valor: number | null;
  etiqueta: string;
  color?: "azul" | "amarillo";
  alto?: string;
}) {
  const pct = valor === null || !Number.isFinite(valor) ? 0 : Math.max(0, Math.min(100, valor * 100));
  return (
    <div
      role="progressbar"
      aria-label={etiqueta}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      className={`${alto} w-full overflow-hidden rounded-full bg-pista`}
    >
      <div className={`h-full rounded-full ${color === "azul" ? "bg-azul" : "bg-amarillo"}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Cifra destacada (mosaico de KPI del diseño «Panel del equipo»). */
export function Cifra({ etiqueta, valor, detalle }: { etiqueta: string; valor: string; detalle?: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-tarjeta border border-borde bg-superficie p-4">
      <span className="text-sm font-semibold text-texto-2">{etiqueta}</span>
      <span className="cifra break-words text-[30px] font-bold leading-none text-azul lg:text-[36px]">{valor}</span>
      {detalle && <span className="text-sm text-texto-2">{detalle}</span>}
    </div>
  );
}

/** Atacar / Defender (no es semáforo: se pinta con la marca, con icono y palabra). */
export function InsigniaZona({ estado }: { estado: EstadoZona }) {
  if (estado === "Atacar")
    return (
      <span className="inline-flex min-h-7 items-center gap-1 whitespace-nowrap rounded-full bg-azul px-2.5 py-0.5 text-[13px] font-semibold text-white">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
          <path d="M4 12L12 4M6 4h6v6" />
        </svg>
        Atacar
      </span>
    );
  return (
    <span className="inline-flex min-h-7 items-center gap-1 whitespace-nowrap rounded-full border border-azul bg-azul-100 px-2.5 py-0.5 text-[13px] font-semibold text-azul">
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
        <path d="M8 2l5 2v4c0 3-2.2 5-5 6-2.8-1-5-3-5-6V4z" />
      </svg>
      Defender
    </span>
  );
}

export function PorConfirmar() {
  return (
    <span
      title="Participación de muestra: el cliente debe confirmar la cifra real"
      className="inline-flex items-center whitespace-nowrap rounded-full border border-borde-fuerte bg-superficie px-2 py-0.5 text-[12px] font-semibold text-texto-2"
    >
      por confirmar
    </span>
  );
}
