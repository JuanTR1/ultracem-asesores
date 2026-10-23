import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { iconoLocalPremio, type EstadoCanje, type PremioCatalogo } from "@/lib/calculos/catalogo";
import { supabasePublicEnv } from "@/lib/supabase/env";
import { crearClienteServidor } from "@/lib/supabase/server";

/** Catálogo de puntos y canjes (B14). Lecturas con la sesión del usuario: RLS decide qué ve cada rol. */

export const COLUMNAS_PREMIO =
  "id, clave, nombre, descripcion, tipo, puntos, nivel_min, limite_cantidad, limite_periodo, cupo_equipo_mes, ilustracion, imagen_path, aliado_por_confirmar, estado, orden";
export const COLUMNAS_CANJE = "id, asesor_id, premio_id, premio_nombre, puntos, estado, motivo, creado_en, revisado_en, entregado_en";

export type Canje = {
  id: string;
  asesor_id: string;
  premio_id: string;
  premio_nombre: string;
  puntos: number;
  estado: EstadoCanje;
  motivo: string | null;
  creado_en: string;
  revisado_en: string | null;
  entregado_en: string | null;
};

/** La tabla aún no existe: falta correr 0004_catalogo.sql. */
export const esSinTabla = (e: { code?: string } | null | undefined) => e?.code === "42P01" || e?.code === "PGRST205" || e?.code === "PGRST202";
export const AVISO_MIGRACION = "El catálogo de puntos estará disponible cuando se aplique la migración 0004_catalogo.sql en Supabase.";

/** URL pública de una foto del bucket «premios». */
export function urlImagenPremio(path: string | null): string | null {
  const env = supabasePublicEnv();
  if (!path || !env) return null;
  return `${env.url}/storage/v1/object/public/premios/${path.split("/").map(encodeURIComponent).join("/")}`;
}

/** Imagen que se muestra en la tarjeta: la foto subida por el supervisor y, si no hay, el icono generado (D-52). */
export const imagenPremio = (p: Pick<PremioCatalogo, "clave" | "imagen_path">) => urlImagenPremio(p.imagen_path) ?? iconoLocalPremio(p.clave);

const aPremio = (p: Record<string, unknown>) => ({ ...(p as PremioCatalogo), puntos: Number(p.puntos), cupo_equipo_mes: p.cupo_equipo_mes === null ? null : Number(p.cupo_equipo_mes) });
const aCanje = (c: Record<string, unknown>) => ({ ...(c as Canje), puntos: Number(c.puntos) });

export type ResultadoCatalogo<T> = { estado: "ok"; datos: T } | { estado: "sin-migracion" } | { estado: "error" } | { estado: "sin-configurar" };

/** Lo que ve el asesor: premios activos (RLS) y uso del cupo de equipo del mes (agregado). */
export async function cargarCatalogoAsesor(): Promise<ResultadoCatalogo<{ premios: PremioCatalogo[]; usoEquipo: Map<string, number> }>> {
  const sb = await crearClienteServidor();
  if (!sb) return { estado: "sin-configurar" };
  try {
    const [premios, uso] = await Promise.all([
      sb.from("premios_catalogo").select(COLUMNAS_PREMIO).eq("estado", "activo").order("nivel_min").order("puntos").order("orden"),
      sb.rpc("uso_equipo_mes"),
    ]);
    if (esSinTabla(premios.error) || esSinTabla(uso.error)) return { estado: "sin-migracion" };
    if (premios.error || uso.error) throw new Error(premios.error?.message ?? uso.error?.message);
    const usoEquipo = new Map(((uso.data ?? []) as { premio_id: string; usados: number }[]).map((u) => [u.premio_id, Number(u.usados)]));
    return { estado: "ok", datos: { premios: (premios.data ?? []).map(aPremio), usoEquipo } };
  } catch (e) {
    console.error("cargarCatalogoAsesor", e);
    return { estado: "error" };
  }
}

/** Canjes de un asesor (RLS: solo los suyos; el supervisor, cualquiera). Tolera la tabla ausente. */
export async function leerCanjesAsesor(sb: SupabaseClient, asesorId: string): Promise<{ canjes: Canje[]; disponible: boolean }> {
  const { data, error } = await sb.from("canjes").select(COLUMNAS_CANJE).eq("asesor_id", asesorId).order("creado_en", { ascending: false }).limit(500);
  if (esSinTabla(error)) return { canjes: [], disponible: false };
  if (error) throw new Error(`canjes: ${error.message}`);
  return { canjes: (data ?? []).map(aCanje), disponible: true };
}

export type CanjeConAsesor = Canje & { asesor: { codigo: string; nombre: string } | null };

/** Vista del supervisor: catálogo completo (sin eliminados) y canjes con el nombre del asesor. */
export async function cargarCatalogoSupervisor(): Promise<ResultadoCatalogo<{ premios: PremioCatalogo[]; canjes: CanjeConAsesor[]; usoEquipo: Map<string, number> }>> {
  const sb = await crearClienteServidor();
  if (!sb) return { estado: "sin-configurar" };
  try {
    const [premios, canjes, uso] = await Promise.all([
      sb.from("premios_catalogo").select(COLUMNAS_PREMIO).neq("estado", "eliminado").order("nivel_min").order("puntos").order("orden"),
      sb.from("canjes").select(`${COLUMNAS_CANJE}, asesores(codigo, nombre)`).order("creado_en", { ascending: false }).limit(1000),
      sb.rpc("uso_equipo_mes"),
    ]);
    if (esSinTabla(premios.error) || esSinTabla(canjes.error) || esSinTabla(uso.error)) return { estado: "sin-migracion" };
    const err = premios.error ?? canjes.error ?? uso.error;
    if (err) throw new Error(err.message);
    return {
      estado: "ok",
      datos: {
        premios: (premios.data ?? []).map(aPremio),
        canjes: (canjes.data ?? []).map((c) => {
          const a = (c as { asesores: unknown }).asesores;
          return { ...aCanje(c), asesor: (Array.isArray(a) ? a[0] : a) ?? null } as CanjeConAsesor;
        }),
        usoEquipo: new Map(((uso.data ?? []) as { premio_id: string; usados: number }[]).map((u) => [u.premio_id, Number(u.usados)])),
      },
    };
  } catch (e) {
    console.error("cargarCatalogoSupervisor", e);
    return { estado: "error" };
  }
}

/** Un premio para editar (admin). */
export async function cargarPremio(id: string): Promise<PremioCatalogo | null> {
  const sb = await crearClienteServidor();
  if (!sb) return null;
  const { data, error } = await sb.from("premios_catalogo").select(COLUMNAS_PREMIO).eq("id", id).neq("estado", "eliminado").maybeSingle();
  if (error || !data) return null;
  return aPremio(data);
}

/** Niveles (orden, nombre, puntos mínimos) para formularios y textos del catálogo. */
export async function leerNiveles(): Promise<{ orden: number; nombre: string; puntos_min: number }[]> {
  const sb = await crearClienteServidor();
  if (!sb) return [];
  const { data } = await sb.from("niveles").select("orden, nombre, puntos_min").order("orden");
  return (data ?? []) as { orden: number; nombre: string; puntos_min: number }[];
}
