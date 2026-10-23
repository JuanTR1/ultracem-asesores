import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { cache } from "react";
import { calcularResumen, mesesDelPeriodo, type DatosBase, type Resumen } from "@/lib/calculos/agregados";
import { hoyBogota } from "@/lib/fecha";
import { esSinTabla, leerCanjesAsesor, type Canje } from "./catalogo";
import { DIAS_ENTRE_VISITAS_EXTRA, type VisitaExtra } from "@/lib/calculos/visitas-extra";
import { crearClienteServidor } from "@/lib/supabase/server";

const PAGINA = 1000; // límite por petición de la API de Supabase

/** Lee todas las filas de una tabla en páginas de 1.000 (las ventas pasan de 4.900). */
async function leerTodo<T>(sb: SupabaseClient, tabla: string, columnas: string, orden = "id"): Promise<T[]> {
  // Primera página con el conteo total; el resto de páginas se piden en paralelo.
  const primera = await sb.from(tabla).select(columnas, { count: "exact" }).order(orden).range(0, PAGINA - 1);
  if (primera.error) throw new Error(`${tabla}: ${primera.error.message}`);
  const total = primera.count ?? primera.data?.length ?? 0;
  const resto = [];
  for (let desde = PAGINA; desde < total; desde += PAGINA) {
    resto.push(sb.from(tabla).select(columnas).order(orden).range(desde, desde + PAGINA - 1));
  }
  const paginas = await Promise.all(resto);
  const filas = [...((primera.data ?? []) as T[])];
  for (const p of paginas) {
    if (p.error) throw new Error(`${tabla}: ${p.error.message}`);
    filas.push(...((p.data ?? []) as T[]));
  }
  return filas;
}

export type Nivel = { orden: number; nombre: string; puntos_min: number; premio_simbolico: string };
export type TareasHoy = { generadas: number; asesoresConTarea: number; sugerencias: number; hechas: number; pendientes: number };

export type DatosSupervisor = {
  resumen: Resumen;
  meses: string[];
  niveles: Nivel[];
  puntosPorAsesor: Map<string, number>;
  tareasHoy: TareasHoy;
  historialMetas: { asesor_id: string; campo: string; valor_anterior: number | null; valor_nuevo: number; cambiado_en: string }[];
};

export type ResultadoCarga<T> = { estado: "ok"; datos: T } | { estado: "vacio" } | { estado: "sin-configurar" } | { estado: "error"; mensaje: string };

async function leerParametros(sb: SupabaseClient) {
  const { data, error } = await sb.from("parametros").select("clave, valor");
  if (error) throw new Error(`parametros: ${error.message}`);
  const p = new Map((data ?? []).map((x) => [x.clave as string, x.valor as string]));
  return {
    inicio: p.get("periodo_inicio") ?? "2026-01-01",
    fin: p.get("periodo_fin") ?? "2026-07-01",
    objetivoNacional: Number(p.get("participacion_objetivo_nacional") ?? "0.10"),
  };
}

/**
 * Todo lo que necesita la vista supervisor, leído con la sesión del usuario (RLS: el admin lee todo).
 * Se cachea por petición: el layout y la página comparten la misma lectura.
 */
export const cargarDatosSupervisor = cache(async (): Promise<ResultadoCarga<DatosSupervisor>> => {
  const sb = await crearClienteServidor();
  if (!sb) return { estado: "sin-configurar" };
  try {
    const par = await leerParametros(sb);
    const meses = mesesDelPeriodo(par.inicio, par.fin);
    const [departamentos, municipios, asesores, asesorMunicipios, clientes, ventas, niveles, puntos, tareas, historial] = await Promise.all([
      leerTodo<DatosBase["departamentos"][number]>(sb, "departamentos", "id, codigo, nombre, capital, participacion_objetivo, participacion_por_confirmar, zona_comercial"),
      leerTodo<DatosBase["municipios"][number]>(sb, "municipios", "id, departamento_id, nombre, es_capital, mercado_t, potencial_constructivo"),
      leerTodo<DatosBase["asesores"][number]>(sb, "asesores", "id, codigo, nombre, departamento_id, participacion_objetivo, clientes_objetivo, recuperados_objetivo, nuevos_objetivo, cobertura_objetivo", "codigo"),
      leerTodo<DatosBase["asesorMunicipios"][number]>(sb, "asesor_municipios", "asesor_id, municipio_id, fraccion_mercado", "asesor_id"),
      leerTodo<DatosBase["clientes"][number]>(sb, "clientes", "id, asesor_id, municipio_id, nombre, tipo, fecha_primera_compra, tamano_estimado_t, telefono, direccion"),
      leerTodo<DatosBase["ventas"][number]>(sb, "ventas", "id, cliente_id, periodo, toneladas, num_pedidos"),
      leerTodo<Nivel>(sb, "niveles", "orden, nombre, puntos_min, premio_simbolico", "orden"),
      leerTodo<{ asesor_id: string; puntos: number }>(sb, "puntos_eventos", "id, asesor_id, puntos"),
      // Tareas del día de hoy (Bogotá) con sus sugerencias.
      (async () => {
        const { data, error } = await sb.from("tareas_dia").select("id, asesor_id, tarea_items(estado)").eq("fecha", hoyBogota());
        if (error) throw new Error(`tareas_dia: ${error.message}`);
        return (data ?? []) as { id: string; asesor_id: string; tarea_items: { estado: string }[] }[];
      })(),
      sb.from("metas_historial").select("asesor_id, campo, valor_anterior, valor_nuevo, cambiado_en").order("cambiado_en", { ascending: false }).limit(10),
    ]);
    if (historial.error) throw new Error(`metas_historial: ${historial.error.message}`);
    if (asesores.length === 0 || municipios.length === 0) return { estado: "vacio" };

    const resumen = calcularResumen({
      meses,
      participacionObjetivoNacional: par.objetivoNacional,
      departamentos,
      municipios,
      asesores,
      asesorMunicipios,
      clientes,
      ventas,
    });
    const puntosPorAsesor = new Map<string, number>();
    for (const p of puntos) puntosPorAsesor.set(p.asesor_id, (puntosPorAsesor.get(p.asesor_id) ?? 0) + Number(p.puntos));
    const items = tareas.flatMap((t) => t.tarea_items ?? []);
    const hechas = items.filter((i) => i.estado === "hecha").length;
    return {
      estado: "ok",
      datos: {
        resumen,
        meses,
        niveles,
        puntosPorAsesor,
        tareasHoy: {
          generadas: tareas.length,
          asesoresConTarea: new Set(tareas.map((t) => t.asesor_id)).size,
          sugerencias: items.length,
          hechas,
          pendientes: items.length - hechas,
        },
        historialMetas: (historial.data ?? []).map((h) => ({
          ...h,
          valor_anterior: h.valor_anterior === null ? null : Number(h.valor_anterior),
          valor_nuevo: Number(h.valor_nuevo),
        })),
      },
    };
  } catch (e) {
    console.error("cargarDatosSupervisor", e);
    return { estado: "error", mensaje: "No pudimos leer los datos." };
  }
});

export type ItemTarea = {
  id: string;
  orden: number;
  tipo_accion: "recuperar" | "nuevo" | "municipio_sin_compra" | "subir_pedido";
  razon: string;
  estado: "pendiente" | "hecha";
  resultado: string | null;
  hecha_en: string | null;
  cliente_id: string;
};
export type TareaHoy = {
  id: string;
  fecha: string;
  origen: "ia" | "reglas";
  modelo: string | null;
  mensaje_animo: string | null;
  mensaje_recordatorio: string | null;
  creada_en: string;
  items: ItemTarea[];
};
export type EventoPuntos = { fecha: string; accion: string; puntos: number; tarea_item_id: string | null };

export type DatosAsesor = {
  asesor: Resumen["asesores"][number];
  clientes: Resumen["clientes"];
  municipios: Resumen["municipios"];
  meses: string[];
  nacional: { mercadoT: number; ventasT: number; participacionObjetivo: number; asesores: number } | null;
  niveles: Nivel[];
  puntos: EventoPuntos[];
  tareaHoy: TareaHoy | null;
  /** Canjes del catálogo de puntos (B14); vacío si aún no se aplicó 0004_catalogo.sql. */
  canjes: Canje[];
  canjesDisponibles: boolean;
  /** Visitas extra de los últimos días (B29); vacío si aún no se aplicó 0008_visitas_extra.sql. */
  visitasExtra: VisitaExtra[];
  visitasExtraDisponibles: boolean;
  hoy: string;
};

/** Visitas extra desde hace DIAS_ENTRE_VISITAS_EXTRA días hasta hoy (las que afectan la elegibilidad). */
export async function leerVisitasExtra(sb: SupabaseClient, asesorId: string, hoy: string): Promise<{ visitas: VisitaExtra[]; disponible: boolean }> {
  const desde = new Date(`${hoy}T12:00:00Z`);
  desde.setUTCDate(desde.getUTCDate() - DIAS_ENTRE_VISITAS_EXTRA);
  const { data, error } = await sb.from("visitas_extra").select("cliente_id, fecha, estado_cliente").eq("asesor_id", asesorId).gte("fecha", desde.toISOString().slice(0, 10)).limit(500);
  if (esSinTabla(error)) return { visitas: [], disponible: false };
  if (error) throw new Error(`visitas_extra: ${error.message}`);
  return { visitas: (data ?? []) as VisitaExtra[], disponible: true };
}

/** Lee todas las filas de una consulta en páginas de 1.000 (límite de la API), sin perder filas (D5). */
async function leerPaginas<T>(consulta: (desde: number, hasta: number) => PromiseLike<{ data: unknown[] | null; error: { message: string } | null }>): Promise<T[]> {
  const filas: T[] = [];
  for (let desde = 0; ; desde += PAGINA) {
    const { data, error } = await consulta(desde, desde + PAGINA - 1);
    if (error) throw new Error(error.message);
    filas.push(...((data ?? []) as T[]));
    if (!data || data.length < PAGINA) return filas;
  }
}

/** Lee la tarea de hoy de un asesor con sus sugerencias (o null si aún no existe). */
export async function leerTareaHoy(sb: SupabaseClient, asesorId: string, hoy: string): Promise<TareaHoy | null> {
  const { data, error } = await sb
    .from("tareas_dia")
    .select("id, fecha, origen, modelo, mensaje_animo, mensaje_recordatorio, creada_en, tarea_items(id, orden, tipo_accion, razon, estado, resultado, hecha_en, cliente_id)")
    .eq("asesor_id", asesorId)
    .eq("fecha", hoy)
    .maybeSingle();
  if (error) throw new Error(`tareas_dia: ${error.message}`);
  if (!data) return null;
  const t = data as unknown as TareaHoy & { tarea_items: ItemTarea[] };
  return { ...t, items: [...(t.tarea_items ?? [])].sort((a, b) => a.orden - b.orden) };
}

/**
 * Todo lo de la vista de un asesor con el cliente dado. Con la sesión del usuario, RLS solo deja
 * ver lo del propio asesor (o todo al supervisor); el cron usa el cliente de servicio.
 * El KPI nacional sale de resumen_nacional() (agregado, sin exponer ventas de otros).
 */
export async function cargarDatosAsesorCon(sb: SupabaseClient, codigo: string, opciones: { nacional?: boolean } = {}): Promise<ResultadoCarga<DatosAsesor>> {
  try {
    const hoy = hoyBogota();
    const par = await leerParametros(sb);
    const meses = mesesDelPeriodo(par.inicio, par.fin);
    const { data: asesor, error: errA } = await sb
      .from("asesores")
      .select("id, codigo, nombre, departamento_id, participacion_objetivo, clientes_objetivo, recuperados_objetivo, nuevos_objetivo, cobertura_objetivo")
      .eq("codigo", codigo)
      .maybeSingle<DatosBase["asesores"][number]>();
    if (errA) throw new Error(`asesores: ${errA.message}`);
    if (!asesor) return { estado: "vacio" };

    const [asign, clientes, departamentos, nacional, niveles, puntos, tareaHoy, canjes, visitas] = await Promise.all([
      sb.from("asesor_municipios").select("asesor_id, municipio_id, fraccion_mercado").eq("asesor_id", asesor.id),
      leerPaginas<DatosBase["clientes"][number]>((d, h) =>
        sb.from("clientes").select("id, codigo, asesor_id, municipio_id, nombre, tipo, fecha_primera_compra, tamano_estimado_t, telefono, direccion").eq("asesor_id", asesor.id).order("id").range(d, h),
      ),
      sb.from("departamentos").select("id, codigo, nombre, capital, participacion_objetivo, participacion_por_confirmar, zona_comercial"),
      opciones.nacional === false ? Promise.resolve({ data: null, error: null }) : sb.rpc("resumen_nacional"),
      sb.from("niveles").select("orden, nombre, puntos_min, premio_simbolico").order("orden"),
      leerPaginas<EventoPuntos>((d, h) => sb.from("puntos_eventos").select("id, fecha, accion, puntos, tarea_item_id").eq("asesor_id", asesor.id).order("id").range(d, h)),
      leerTareaHoy(sb, asesor.id, hoy),
      leerCanjesAsesor(sb, asesor.id),
      leerVisitasExtra(sb, asesor.id, hoy),
    ]);
    for (const r of [asign, departamentos, nacional, niveles]) if (r.error) throw new Error(r.error.message);
    const asignaciones = (asign.data ?? []) as DatosBase["asesorMunicipios"];
    const muniIds = [...new Set([...asignaciones.map((x) => x.municipio_id), ...clientes.map((c) => c.municipio_id)])];
    const idsClientes = clientes.map((c) => c.id);
    const [municipios, ventas] = await Promise.all([
      muniIds.length
        ? sb.from("municipios").select("id, departamento_id, nombre, es_capital, mercado_t, potencial_constructivo").in("id", muniIds)
        : Promise.resolve({ data: [], error: null }),
      // Ventas paginadas de verdad (D5); los ids van en lotes para no alargar la URL.
      (async () => {
        const out: DatosBase["ventas"] = [];
        for (let i = 0; i < idsClientes.length; i += 150) {
          const lote = idsClientes.slice(i, i + 150);
          out.push(
            ...(await leerPaginas<DatosBase["ventas"][number]>((d, h) =>
              sb.from("ventas").select("id, cliente_id, periodo, toneladas, num_pedidos").in("cliente_id", lote).order("id").range(d, h),
            )),
          );
        }
        return out;
      })(),
    ]);
    if (municipios.error) throw new Error(municipios.error.message);

    const resumen = calcularResumen({
      meses,
      participacionObjetivoNacional: par.objetivoNacional,
      departamentos: (departamentos.data ?? []) as DatosBase["departamentos"],
      municipios: (municipios.data ?? []) as DatosBase["municipios"],
      asesores: [asesor],
      asesorMunicipios: asignaciones,
      clientes,
      ventas,
    });
    const fila = (nacional.data as { mercado_t: number; ventas_t: number; participacion_objetivo: number; asesores: number }[] | null)?.[0];
    return {
      estado: "ok",
      datos: {
        asesor: resumen.asesores[0],
        clientes: resumen.clientes,
        municipios: resumen.municipios,
        meses,
        nacional: fila
          ? {
              mercadoT: Number(fila.mercado_t),
              ventasT: Number(fila.ventas_t),
              participacionObjetivo: Number(fila.participacion_objetivo ?? par.objetivoNacional),
              asesores: Number(fila.asesores),
            }
          : null,
        niveles: (niveles.data ?? []) as Nivel[],
        puntos: puntos.map((p) => ({ ...p, puntos: Number(p.puntos) })),
        tareaHoy,
        canjes: canjes.canjes,
        canjesDisponibles: canjes.disponible,
        visitasExtra: visitas.visitas,
        visitasExtraDisponibles: visitas.disponible,
        hoy,
      },
    };
  } catch (e) {
    console.error("cargarDatosAsesor", e);
    return { estado: "error", mensaje: "No pudimos leer tus datos." };
  }
}

/** Versión con la sesión del usuario (RLS), cacheada por petición (layout y páginas comparten). */
export const cargarDatosAsesor = cache(async (codigo: string): Promise<ResultadoCarga<DatosAsesor>> => {
  const sb = await crearClienteServidor();
  if (!sb) return { estado: "sin-configurar" };
  return cargarDatosAsesorCon(sb, codigo);
});

const MESES_CORTOS =["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
/** «ene–jul 2026». */
export function etiquetaPeriodo(meses: string[]): string {
  if (!meses.length) return "";
  const [y1, m1] = meses[0].split("-").map(Number);
  const [y2, m2] = meses[meses.length - 1].split("-").map(Number);
  return y1 === y2 ? `${MESES_CORTOS[m1 - 1]}–${MESES_CORTOS[m2 - 1]} ${y2}` : `${MESES_CORTOS[m1 - 1]} ${y1}–${MESES_CORTOS[m2 - 1]} ${y2}`;
}
export const nombreMesCorto = (mes: string) => MESES_CORTOS[Number(mes.slice(5, 7)) - 1] ?? mes;
