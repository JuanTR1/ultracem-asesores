import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { cache } from "react";
import { calcularResumen, mesesDelPeriodo, type DatosBase, type Resumen } from "@/lib/calculos/agregados";
import { hoyBogota } from "@/lib/fecha";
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

export type DatosAsesor = {
  asesor: Resumen["asesores"][number];
  clientes: Resumen["clientes"];
  meses: string[];
  nacional: { mercadoT: number; ventasT: number; participacionObjetivo: number; asesores: number };
};

/**
 * Datos de la vista de un asesor, leídos con la sesión del usuario: RLS solo deja ver los del
 * propio asesor (o todos al supervisor, que abre esta vista para acompañar).
 * El KPI nacional sale de resumen_nacional() (agregado, sin exponer ventas de otros).
 */
export const cargarDatosAsesor = cache(async (codigo: string): Promise<ResultadoCarga<DatosAsesor>> => {
  const sb = await crearClienteServidor();
  if (!sb) return { estado: "sin-configurar" };
  try {
    const par = await leerParametros(sb);
    const meses = mesesDelPeriodo(par.inicio, par.fin);
    const { data: asesor, error: errA } = await sb
      .from("asesores")
      .select("id, codigo, nombre, departamento_id, participacion_objetivo, clientes_objetivo, recuperados_objetivo, nuevos_objetivo, cobertura_objetivo")
      .eq("codigo", codigo)
      .maybeSingle<DatosBase["asesores"][number]>();
    if (errA) throw new Error(`asesores: ${errA.message}`);
    if (!asesor) return { estado: "vacio" };

    const [asign, clientes, departamentos, nacional] = await Promise.all([
      sb.from("asesor_municipios").select("asesor_id, municipio_id, fraccion_mercado").eq("asesor_id", asesor.id),
      sb.from("clientes").select("id, asesor_id, municipio_id, nombre, tipo, fecha_primera_compra, tamano_estimado_t, telefono, direccion").eq("asesor_id", asesor.id),
      sb.from("departamentos").select("id, codigo, nombre, capital, participacion_objetivo, participacion_por_confirmar, zona_comercial"),
      sb.rpc("resumen_nacional"),
    ]);
    for (const r of [asign, clientes, departamentos, nacional]) if (r.error) throw new Error(r.error.message);
    const asignaciones = (asign.data ?? []) as DatosBase["asesorMunicipios"];
    const filasClientes = (clientes.data ?? []) as DatosBase["clientes"];
    const muniIds = [...new Set([...asignaciones.map((x) => x.municipio_id), ...filasClientes.map((c) => c.municipio_id)])];
    const [municipios, ventas] = await Promise.all([
      muniIds.length
        ? sb.from("municipios").select("id, departamento_id, nombre, es_capital, mercado_t, potencial_constructivo").in("id", muniIds)
        : Promise.resolve({ data: [], error: null }),
      filasClientes.length
        ? sb.from("ventas").select("cliente_id, periodo, toneladas, num_pedidos").in("cliente_id", filasClientes.map((c) => c.id)).range(0, 4999)
        : Promise.resolve({ data: [], error: null }),
    ]);
    if (municipios.error) throw new Error(municipios.error.message);
    if (ventas.error) throw new Error(ventas.error.message);

    const resumen = calcularResumen({
      meses,
      participacionObjetivoNacional: par.objetivoNacional,
      departamentos: (departamentos.data ?? []) as DatosBase["departamentos"],
      municipios: (municipios.data ?? []) as DatosBase["municipios"],
      asesores: [asesor],
      asesorMunicipios: asignaciones,
      clientes: filasClientes,
      ventas: (ventas.data ?? []) as DatosBase["ventas"],
    });
    const fila = (nacional.data as { mercado_t: number; ventas_t: number; participacion_objetivo: number; asesores: number }[] | null)?.[0];
    return {
      estado: "ok",
      datos: {
        asesor: resumen.asesores[0],
        clientes: resumen.clientes,
        meses,
        nacional: {
          mercadoT: Number(fila?.mercado_t ?? 0),
          ventasT: Number(fila?.ventas_t ?? 0),
          participacionObjetivo: Number(fila?.participacion_objetivo ?? par.objetivoNacional),
          asesores: Number(fila?.asesores ?? 0),
        },
      },
    };
  } catch (e) {
    console.error("cargarDatosAsesor", e);
    return { estado: "error", mensaje: "No pudimos leer tus datos." };
  }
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
