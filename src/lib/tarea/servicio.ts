import "server-only";

import { leerTareaHoy, type DatosAsesor, type TareaHoy } from "@/lib/datos/cargar";
import { crearClienteAdmin } from "@/lib/supabase/admin";
import { contextoClientes } from "./contexto";
import { elegirCandidatos, sugerirConIA } from "./ia";
import { candidatosPorTipo, sugerirPorReglas, type TareaGenerada } from "./reglas";

export type ResultadoTarea = { estado: "ok"; tarea: TareaHoy } | { estado: "sin-sugerencias"; tarea: TareaHoy | null } | { estado: "error"; mensaje: string };

/**
 * Genera la tarea del día (IA si hay GEMINI_API_KEY; si no, o si falla, reglas) a partir de los datos
 * del asesor que ya salieron de la BD. Nunca lanza: la demo no se queda sin tarea (RNF-7).
 */
export async function generarTarea(datos: DatosAsesor): Promise<TareaGenerada & { origen: "ia" | "reglas"; modelo: string | null }> {
  const ctx = contextoClientes(datos.clientes, datos.municipios);
  const ia = await sugerirConIA(elegirCandidatos(candidatosPorTipo(ctx)), {
    apiKey: process.env.GEMINI_API_KEY,
    modelo: process.env.GEMINI_MODEL,
  });
  if (ia) return { ...ia, origen: "ia", modelo: ia.modelo };
  return { ...sugerirPorReglas(ctx, datos.meses), origen: "reglas", modelo: null };
}

/**
 * Devuelve la tarea de hoy del asesor; si no existe, la genera y la guarda (pregenerada por el cron
 * o creada al abrir la vista, D-05). Única por (asesor, fecha): si dos peticiones la crean a la vez,
 * gana la primera y la otra lee esa misma.
 */
export async function obtenerTareaDelDia(datos: DatosAsesor): Promise<ResultadoTarea> {
  if (datos.tareaHoy) return datos.tareaHoy.items.length ? { estado: "ok", tarea: datos.tareaHoy } : { estado: "sin-sugerencias", tarea: datos.tareaHoy };
  const db = crearClienteAdmin();
  if (!db) return { estado: "error", mensaje: "El servidor no tiene configurada la llave para guardar la tarea." };
  try {
    const generada = await generarTarea(datos);
    const asesorId = datos.asesor.id;
    const { data: creada, error } = await db
      .from("tareas_dia")
      .upsert(
        {
          asesor_id: asesorId,
          fecha: datos.hoy,
          origen: generada.origen,
          modelo: generada.modelo,
          mensaje_animo: generada.mensajeAnimo,
          mensaje_recordatorio: generada.mensajeRecordatorio,
        },
        { onConflict: "asesor_id,fecha", ignoreDuplicates: true },
      )
      .select("id");
    if (error) throw new Error(error.message);
    const tareaId = creada?.[0]?.id as string | undefined;
    if (tareaId && generada.items.length) {
      const { error: errItems } = await db.from("tarea_items").insert(
        generada.items.map((it, i) => ({ tarea_id: tareaId, cliente_id: it.cliente_id, orden: i + 1, tipo_accion: it.tipo_accion, razon: it.razon })),
      );
      if (errItems) {
        await db.from("tareas_dia").delete().eq("id", tareaId); // no dejar una tarea a medias
        throw new Error(`tarea_items: ${errItems.message}`);
      }
    }
    const tarea = await leerTareaHoy(db, asesorId, datos.hoy);
    if (!tarea) throw new Error("La tarea no quedó guardada");
    return tarea.items.length ? { estado: "ok", tarea } : { estado: "sin-sugerencias", tarea };
  } catch (e) {
    console.error("obtenerTareaDelDia", e);
    return { estado: "error", mensaje: "No pudimos preparar tu tarea del día." };
  }
}
