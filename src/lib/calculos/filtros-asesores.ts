/**
 * Filtro de las listas de asesores del supervisor (D-54): por nombre (sin tildes ni mayúsculas,
 * también por código) y por estado del semáforo. Puro: se usa en el panel y en Metas.
 */
import { normalizar } from "@/lib/chat/buscar";
import type { EstadoAsesor } from "./asesor";

export const ESTADOS_FILTRO = ["cumple", "en_riesgo", "critico"] as const;
export type EstadoFiltro = (typeof ESTADOS_FILTRO)[number];
export const NOMBRE_ESTADO_FILTRO: Record<EstadoFiltro, string> = { cumple: "Cumple", en_riesgo: "En riesgo", critico: "Crítico" };

export type FiltrosAsesores = { q: string; estado: EstadoFiltro | null };

/** Lee `?q=` y `?estado=` de la URL; un estado desconocido se ignora. */
export function leerFiltros(sp: { q?: string | string[]; estado?: string | string[] }): FiltrosAsesores {
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 60) : "";
  const e = typeof sp.estado === "string" ? sp.estado : "";
  return { q, estado: (ESTADOS_FILTRO as readonly string[]).includes(e) ? (e as EstadoFiltro) : null };
}

export function filtrarAsesores<T extends { nombre: string; codigo: string; estado: EstadoAsesor }>(lista: readonly T[], f: FiltrosAsesores): T[] {
  const palabras = normalizar(f.q).split(" ").filter(Boolean);
  return lista.filter((a) => {
    if (f.estado && a.estado !== f.estado) return false;
    if (!palabras.length) return true;
    const texto = `${normalizar(a.nombre)} ${normalizar(a.codigo)}`;
    return palabras.every((p) => texto.includes(p));
  });
}

/** Query string con los filtros y los demás parámetros de la página (p. ej. dep u orden). */
export function urlConFiltros(base: string, params: Record<string, string | null | undefined>): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) q.set(k, v);
  const s = q.toString();
  return s ? `${base}?${s}` : base;
}
