"use server";

import { revalidatePath } from "next/cache";
import { crearClienteAdmin } from "@/lib/supabase/admin";
import { obtenerSesion } from "@/lib/supabase/sesion";
import { validarMeta, type ErroresMeta } from "@/lib/validacion/metas";

export type EstadoGuardarMeta = {
  ok?: boolean;
  mensaje?: string;
  errores?: ErroresMeta;
  /** Lo que escribió el usuario, para no perderlo si hay error. */
  valores?: { participacion: string; clientes: string };
  /** Marca de tiempo para que el formulario sepa que hubo un guardado nuevo. */
  guardadoEn?: number;
};

const CODIGO = /^A\d{2,3}$/;

/**
 * RF-A5: guarda la participación objetivo y los clientes objetivo de un asesor.
 * Solo el supervisor (rol admin). Valida en el servidor aunque el navegador ya haya validado,
 * escribe con service_role (no hay políticas de escritura en RLS) y deja el cambio en metas_historial.
 */
export async function guardarMeta(_prev: EstadoGuardarMeta, formData: FormData): Promise<EstadoGuardarMeta> {
  const participacion = formData.get("participacion");
  const clientes = formData.get("clientes");
  const codigo = formData.get("codigo");
  const valores = { participacion: typeof participacion === "string" ? participacion : "", clientes: typeof clientes === "string" ? clientes : "" };

  const sesion = await obtenerSesion();
  if (sesion.estado !== "con-sesion" || sesion.perfil.rol !== "admin") {
    return { ok: false, mensaje: "Solo el supervisor puede cambiar metas. Inicia sesión de nuevo.", valores };
  }
  if (typeof codigo !== "string" || !CODIGO.test(codigo)) return { ok: false, mensaje: "Asesor no válido.", valores };

  const v = validarMeta(participacion, clientes);
  if (!v.ok) return { ok: false, errores: v.errores, mensaje: "Revisa los campos marcados.", valores };

  const db = crearClienteAdmin();
  if (!db) return { ok: false, mensaje: "El servidor no tiene configurada la llave para guardar. Avísale al equipo técnico.", valores };

  try {
    const r = await guardarAtomico(db, codigo, v.valor.participacionObjetivo, v.valor.clientesObjetivo, sesion.perfil.id);
    if (r === "no-encontrado") return { ok: false, mensaje: "No encontramos este asesor.", valores };
    if (r === 0) return { ok: true, mensaje: "No había cambios: la meta sigue igual.", valores, guardadoEn: Date.now() };
  } catch (e) {
    console.error("guardarMeta", e);
    return { ok: false, mensaje: "No pudimos guardar la meta. Revisa tu conexión e intenta de nuevo; lo que escribiste sigue aquí.", valores };
  }

  // Recalcula el panel, las zonas y la vista del asesor.
  revalidatePath("/supervisor", "layout");
  revalidatePath(`/asesor/${codigo}`);
  return { ok: true, mensaje: "Meta guardada. El avance ya está recalculado.", valores, guardadoEn: Date.now() };
}

type Db = NonNullable<ReturnType<typeof crearClienteAdmin>>;

/**
 * Guarda la meta y su historial juntos. Usa la función SQL `guardar_meta_asesor` (migración 0002,
 * una sola transacción). Si la migración aún no está aplicada, hace lo mismo en dos pasos y, si el
 * historial falla, deshace el cambio de meta y lanza error: nunca informa éxito sin dejar rastro (D4).
 * Devuelve el número de campos cambiados o «no-encontrado».
 */
async function guardarAtomico(db: Db, codigo: string, participacion: number, clientes: number, usuario: string): Promise<number | "no-encontrado"> {
  const rpc = await db.rpc("guardar_meta_asesor", { p_codigo: codigo, p_participacion: participacion, p_clientes: clientes, p_usuario: usuario });
  if (!rpc.error) return Number((rpc.data as { cambios?: number } | null)?.cambios ?? 0);
  if (rpc.error.code === "P0002") return "no-encontrado";
  const funcionNoExiste = rpc.error.code === "PGRST202" || rpc.error.code === "42883";
  if (!funcionNoExiste) throw new Error(rpc.error.message);

  // Respaldo sin la migración 0002: actualizar, registrar y, si el registro falla, revertir.
  const { data: actual, error: errLectura } = await db
    .from("asesores")
    .select("id, participacion_objetivo, clientes_objetivo")
    .eq("codigo", codigo)
    .maybeSingle();
  if (errLectura) throw new Error(errLectura.message);
  if (!actual) return "no-encontrado";
  const antes = { participacion_objetivo: Number(actual.participacion_objetivo), clientes_objetivo: Number(actual.clientes_objetivo) };
  const cambios: { campo: "participacion_objetivo" | "clientes_objetivo"; anterior: number; nuevo: number }[] = [];
  if (Math.abs(antes.participacion_objetivo - participacion) > 1e-9)
    cambios.push({ campo: "participacion_objetivo", anterior: antes.participacion_objetivo, nuevo: participacion });
  if (antes.clientes_objetivo !== clientes) cambios.push({ campo: "clientes_objetivo", anterior: antes.clientes_objetivo, nuevo: clientes });
  if (cambios.length === 0) return 0;

  const { error: errUpd } = await db
    .from("asesores")
    .update({ participacion_objetivo: participacion, clientes_objetivo: clientes, actualizado_en: new Date().toISOString() })
    .eq("id", actual.id);
  if (errUpd) throw new Error(errUpd.message);
  const { error: errHist } = await db
    .from("metas_historial")
    .insert(cambios.map((c) => ({ asesor_id: actual.id, campo: c.campo, valor_anterior: c.anterior, valor_nuevo: c.nuevo, cambiado_por: usuario })));
  if (errHist) {
    await db.from("asesores").update(antes).eq("id", actual.id); // deshacer
    throw new Error(`metas_historial: ${errHist.message}`);
  }
  return cambios.length;
}
