import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { cache } from "react";
import {
  calcularRanking,
  fechaBogota,
  lunesDeSemana,
  posicionDeAsesor,
  rangoSemana,
  semanaCerrada,
  type PosicionAsesor,
  type PuntosSemana,
  type RangoSemana,
  type RankingDepartamento,
  type Realizada,
} from "@/lib/calculos/ranking";
import { crearClienteAdmin } from "@/lib/supabase/admin";

/**
 * Ranking semanal por departamento (D-25), calculado al vuelo en el servidor con el cliente de
 * servicio: necesita las tareas de todo el departamento. A la vista del ASESOR solo llega su
 * posición (posicionDeAsesor), nunca los datos de compañeros.
 */

const PAGINA = 1000;

async function paginas<T>(consulta: (d: number, h: number) => PromiseLike<{ data: unknown[] | null; error: { message: string } | null }>): Promise<T[]> {
  const out: T[] = [];
  for (let d = 0; ; d += PAGINA) {
    const { data, error } = await consulta(d, d + PAGINA - 1);
    if (error) throw new Error(error.message);
    out.push(...((data ?? []) as T[]));
    if (!data || data.length < PAGINA) return out;
  }
}

export type PremioGuardado = {
  id: string;
  semana_inicio: string;
  departamento_id: string;
  asesor_id: string;
  puesto: number;
  premio: string;
  estado: "asignado" | "entregado";
  asignado_en: string;
  entregado_en: string | null;
};

export type DatosRanking = {
  rango: RangoSemana;
  cerrada: boolean;
  ranking: RankingDepartamento[];
  premios: PremioGuardado[];
  /** false si la tabla premios_semanales aún no existe (falta aplicar la migración 0003). */
  premiosDisponibles: boolean;
};

const tablaNoExiste = (e: { code?: string; message?: string } | null) =>
  Boolean(e && (e.code === "42P01" || e.code === "PGRST205" || /premios_semanales/.test(e.message ?? "") && /does not exist|schema cache/.test(e.message ?? "")));

/** Tareas realizadas en la semana. Hoy: sugerencias hechas; aquí se sumarán otras fuentes (actividades extra). */
async function realizadasDeSemana(db: SupabaseClient, rango: RangoSemana, asesorIds: string[]): Promise<Realizada[]> {
  const items = await paginas<{ id: string; hecha_en: string; tareas_dia: { asesor_id: string } | { asesor_id: string }[] }>((d, h) =>
    db
      .from("tarea_items")
      .select("id, hecha_en, tareas_dia!inner(asesor_id)")
      .eq("estado", "hecha")
      .gte("hecha_en", rango.desde)
      .lt("hecha_en", rango.hasta)
      .in("tareas_dia.asesor_id", asesorIds)
      .order("id")
      .range(d, h),
  );
  return items.map((i) => ({ asesor_id: (Array.isArray(i.tareas_dia) ? i.tareas_dia[0] : i.tareas_dia).asesor_id, cuando: i.hecha_en }));
}

async function calcular(db: SupabaseClient, lunes: string, departamentoId?: string): Promise<Omit<DatosRanking, "premios" | "premiosDisponibles">> {
  const rango = rangoSemana(lunes);
  let qAsesores = db.from("asesores").select("id, nombre, departamento_id").order("codigo");
  if (departamentoId) qAsesores = qAsesores.eq("departamento_id", departamentoId);
  const [deps, asesores] = await Promise.all([db.from("departamentos").select("id, nombre").order("nombre"), qAsesores]);
  if (deps.error) throw new Error(deps.error.message);
  if (asesores.error) throw new Error(asesores.error.message);
  const ids = (asesores.data ?? []).map((a) => a.id as string);
  const [realizadas, puntos] = ids.length
    ? await Promise.all([
        realizadasDeSemana(db, rango, ids),
        paginas<PuntosSemana>((d, h) =>
          db.from("puntos_eventos").select("id, asesor_id, puntos, fecha").in("asesor_id", ids).gte("fecha", rango.lunes).lte("fecha", rango.sabado).order("id").range(d, h),
        ),
      ])
    : [[], []];
  const conAsesores = new Set((asesores.data ?? []).map((a) => a.departamento_id as string));
  const ranking = calcularRanking({
    rango,
    departamentos: (deps.data ?? []).filter((d) => conAsesores.has(d.id as string)) as { id: string; nombre: string }[],
    asesores: (asesores.data ?? []) as { id: string; nombre: string; departamento_id: string }[],
    realizadas,
    puntos: puntos.map((p) => ({ ...p, puntos: Number(p.puntos) })),
  });
  return { rango, cerrada: semanaCerrada(lunes, new Date()), ranking };
}

export type ResultadoRanking<T> = { estado: "ok"; datos: T } | { estado: "sin-configurar" } | { estado: "error"; mensaje: string };

/** Ranking completo de una semana (solo para la vista del supervisor). */
export const cargarRankingSemana = cache(async (lunes: string): Promise<ResultadoRanking<DatosRanking>> => {
  const db = crearClienteAdmin();
  if (!db) return { estado: "sin-configurar" };
  try {
    const base = await calcular(db, lunes);
    const { data, error } = await db.from("premios_semanales").select("*").eq("semana_inicio", lunes);
    if (error && !tablaNoExiste(error)) throw new Error(error.message);
    return { estado: "ok", datos: { ...base, premios: (data ?? []) as PremioGuardado[], premiosDisponibles: !error } };
  } catch (e) {
    console.error("cargarRankingSemana", e);
    return { estado: "error", mensaje: "No pudimos calcular el ranking." };
  }
});

export type DatosRankingAsesor = { posicion: PosicionAsesor | null; premios: PremioGuardado[]; rango: RangoSemana };

/**
 * Lo que ve el asesor: su posición en la semana en curso (sin datos de compañeros) y SUS premios.
 * Nunca lanza: si algo falla, la tarjeta simplemente no se muestra.
 */
export const cargarRankingAsesor = cache(async (asesorId: string, departamentoId: string): Promise<DatosRankingAsesor | null> => {
  const db = crearClienteAdmin();
  if (!db) return null;
  try {
    const lunes = lunesDeSemana(fechaBogota(new Date()));
    const base = await calcular(db, lunes, departamentoId);
    const { data, error } = await db
      .from("premios_semanales")
      .select("*")
      .eq("asesor_id", asesorId)
      .order("semana_inicio", { ascending: false })
      .limit(5);
    if (error && !tablaNoExiste(error)) throw new Error(error.message);
    return { posicion: posicionDeAsesor(base.ranking, asesorId), premios: (data ?? []) as PremioGuardado[], rango: base.rango };
  } catch (e) {
    console.error("cargarRankingAsesor", e);
    return null;
  }
});
