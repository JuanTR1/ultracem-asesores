"use server";

import { revalidatePath } from "next/cache";
import { BONO_POR_MISION, ETIQUETA_RESULTADO, esTipoMision, eventosMision, nivelDe, totalPuntos, type Nivel } from "@/lib/calculos/gamificacion";
import { hoyBogota } from "@/lib/fecha";
import { formatoNumero } from "@/lib/formato";
import { crearClienteAdmin } from "@/lib/supabase/admin";
import { obtenerSesion } from "@/lib/supabase/sesion";

export type EstadoMarcar = {
  ok?: boolean;
  mensaje?: string;
  puntos?: number;
  nivelNuevo?: string | null;
  nivelOrden?: number | null;
  premio?: string | null;
  bono?: string;
  /** Misiones que quedan pendientes en la tarea de hoy tras marcar (0 = día completo, D-53). */
  pendientes?: number | null;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * RF-V4: marcar una sugerencia de la tarea de hoy como hecha.
 * - Solo el propio asesor (el supervisor mira, no marca) y solo sugerencias de su tarea de HOY.
 * - Idempotente: el ítem pasa de «pendiente» a «hecha» una sola vez y puntos_eventos tiene única
 *   (tarea_item_id, accion); un doble clic o un reenvío no suma dos veces.
 * - Si no se pueden guardar los puntos, la sugerencia vuelve a quedar pendiente.
 * - Antitrampa (D-37): el asesor NO elige el resultado. Los puntos salen del tipo de misión guardado
 *   en el ítem (10 + bono del tipo). Si el formulario trae cualquier otro campo (resultado, tipo,
 *   puntos…), se rechaza.
 */
export async function marcarSugerencia(_prev: EstadoMarcar, formData: FormData): Promise<EstadoMarcar> {
  const itemId = formData.get("item");
  // Solo se acepta «item» (más los campos internos de Next, que empiezan por «$»).
  const extras = [...formData.keys()].filter((k) => k !== "item" && !k.startsWith("$"));

  const sesion = await obtenerSesion();
  if (sesion.estado !== "con-sesion") return { ok: false, mensaje: "Tu sesión terminó. Inicia sesión de nuevo." };
  const asesorId = sesion.perfil.asesor_id;
  if (sesion.perfil.rol !== "asesor" || !asesorId) return { ok: false, mensaje: "Solo el asesor puede marcar sus sugerencias." };
  if (typeof itemId !== "string" || !UUID.test(itemId)) return { ok: false, mensaje: "Sugerencia no válida." };
  if (extras.length) return { ok: false, mensaje: "Los puntos de cada misión los calcula el sistema; no se aceptan otros datos." };

  const db = crearClienteAdmin();
  if (!db) return { ok: false, mensaje: "El servidor no tiene configurada la llave para guardar." };
  const hoy = hoyBogota();
  try {
    const { data: item, error: errItem } = await db
      .from("tarea_items")
      .select("id, tarea_id, estado, tipo_accion, tareas_dia!inner(asesor_id, fecha)")
      .eq("id", itemId)
      .maybeSingle();
    if (errItem) throw new Error(errItem.message);
    const tarea = item ? (Array.isArray(item.tareas_dia) ? item.tareas_dia[0] : item.tareas_dia) as { asesor_id: string; fecha: string } : null;
    if (!item || !tarea || tarea.asesor_id !== asesorId) return { ok: false, mensaje: "Esta sugerencia no es tuya." };
    if (tarea.fecha !== hoy) return { ok: false, mensaje: "Solo puedes marcar las sugerencias de hoy." };
    if (item.estado === "hecha") return { ok: true, mensaje: "Ya la tenías marcada. Tus puntos están a salvo.", puntos: 0 };
    if (!esTipoMision(item.tipo_accion)) return { ok: false, mensaje: "Esta misión no tiene un tipo válido." };
    const resultado = BONO_POR_MISION[item.tipo_accion];

    // Paso a «hecha» solo si sigue pendiente (evita doble suma con dos clics simultáneos).
    const { data: cambiado, error: errUpd } = await db
      .from("tarea_items")
      .update({ estado: "hecha", resultado, hecha_en: new Date().toISOString() })
      .eq("id", itemId)
      .eq("estado", "pendiente")
      .select("id");
    if (errUpd) throw new Error(errUpd.message);
    if (!cambiado?.length) return { ok: true, mensaje: "Ya la tenías marcada. Tus puntos están a salvo.", puntos: 0 };

    const [antes, niveles] = await Promise.all([
      db.from("puntos_eventos").select("puntos").eq("asesor_id", asesorId),
      db.from("niveles").select("orden, nombre, puntos_min, premio_simbolico").order("orden"),
    ]);
    const eventos = eventosMision(item.tipo_accion);
    const { error: errPts } = await db
      .from("puntos_eventos")
      .upsert(
        eventos.map((e) => ({ asesor_id: asesorId, fecha: hoy, accion: e.accion, puntos: e.puntos, tarea_item_id: itemId })),
        { onConflict: "tarea_item_id,accion", ignoreDuplicates: true },
      );
    if (errPts) {
      await db.from("tarea_items").update({ estado: "pendiente", resultado: null, hecha_en: null }).eq("id", itemId);
      throw new Error(`puntos_eventos: ${errPts.message}`);
    }

    // Cuántas misiones quedan hoy, contadas en la base (no en el navegador): con 0 se celebra el día (D-53).
    const { count: pendientes } = await db.from("tarea_items").select("id", { count: "exact", head: true }).eq("tarea_id", item.tarea_id).eq("estado", "pendiente");
    const ganados = totalPuntos(eventos);
    const totalAntes = totalPuntos((antes.data ?? []) as { puntos: number }[]);
    const lista = (niveles.data ?? []) as Nivel[];
    const nAntes = nivelDe(totalAntes, lista);
    const nDespues = nivelDe(totalAntes + ganados, lista);
    const subio = nAntes && nDespues && nDespues.indice > nAntes.indice ? nDespues.actual : null;
    revalidatePath("/asesor", "layout");
    revalidatePath("/supervisor");
    return {
      ok: true,
      puntos: ganados,
      nivelNuevo: subio?.nombre ?? null,
      nivelOrden: subio?.orden ?? null,
      bono: ETIQUETA_RESULTADO[resultado],
      premio: subio?.premio_simbolico ?? null,
      pendientes: pendientes ?? null,
      mensaje: subio
        ? `+${formatoNumero(ganados)} pts · ${ETIQUETA_RESULTADO[resultado]}. ¡Subiste a ${subio.nombre}! Ganaste: ${subio.premio_simbolico}.`
        : `+${formatoNumero(ganados)} pts · ${ETIQUETA_RESULTADO[resultado]}. ¡Misión completada!`,
    };
  } catch (e) {
    console.error("marcarSugerencia", e);
    return { ok: false, mensaje: "No pudimos guardar. Revisa tu conexión e intenta de nuevo; la sugerencia sigue pendiente." };
  }
}
