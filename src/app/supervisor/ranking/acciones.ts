"use server";

import { revalidatePath } from "next/cache";
import { lunesValido, premioDePuesto, validarAsignacion } from "@/lib/calculos/ranking";
import { cargarRankingSemana } from "@/lib/datos/ranking";
import { notificar, usuarioDeAsesor } from "@/lib/notificaciones/servidor";
import { crearClienteAdmin } from "@/lib/supabase/admin";
import { obtenerSesion } from "@/lib/supabase/sesion";

export type EstadoPremio = { ok?: boolean; mensaje?: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SIN_TABLA = "Para asignar premios falta aplicar la migración 0003_ranking.sql en Supabase.";
const esSinTabla = (e: { code?: string } | null) => e?.code === "42P01" || e?.code === "PGRST205";

async function rolActual() {
  const s = await obtenerSesion();
  return s.estado === "con-sesion" ? s.perfil : null;
}

/**
 * Asigna el premio del puesto 1–3 de un departamento en una semana CERRADA (D-25).
 * El servidor recalcula el ranking: el asesor premiado sale del cálculo, no del formulario.
 */
export async function asignarPremio(_prev: EstadoPremio, formData: FormData): Promise<EstadoPremio> {
  const perfil = await rolActual();
  const lunes = lunesValido(formData.get("semana"));
  const departamentoId = formData.get("departamento");
  const puesto = Number(formData.get("puesto"));
  if (perfil?.rol !== "admin") return { ok: false, mensaje: "Solo el supervisor puede asignar premios." };
  if (typeof departamentoId !== "string" || !UUID.test(departamentoId)) return { ok: false, mensaje: "Departamento no válido." };

  const carga = lunes ? await cargarRankingSemana(lunes) : null;
  if (carga && carga.estado !== "ok") return { ok: false, mensaje: "No pudimos calcular el ranking. Intenta de nuevo." };
  const dep = carga?.estado === "ok" ? carga.datos.ranking.find((r) => r.departamento.id === departamentoId) : undefined;
  const filaPuesto = dep?.filas.find((f) => f.puesto === puesto);
  const error = validarAsignacion({ rol: perfil.rol, lunes, ahora: new Date(), puesto, valido: Boolean(dep?.valido), tareas: filaPuesto?.tareas ?? 0 });
  if (error) return { ok: false, mensaje: error };
  if (carga?.estado === "ok" && !carga.datos.premiosDisponibles) return { ok: false, mensaje: SIN_TABLA };
  const fila = dep!.filas.find((f) => f.puesto === puesto);
  const premio = premioDePuesto(puesto);
  if (!fila || !premio) return { ok: false, mensaje: "No hay asesor en ese puesto." };

  const db = crearClienteAdmin();
  if (!db) return { ok: false, mensaje: "El servidor no tiene configurada la llave para guardar." };
  const { error: errIns } = await db.from("premios_semanales").insert({
    semana_inicio: lunes,
    departamento_id: departamentoId,
    asesor_id: fila.asesor_id,
    puesto,
    premio: premio.nombre,
    asignado_por: perfil.id,
  });
  if (errIns) {
    if (esSinTabla(errIns)) return { ok: false, mensaje: SIN_TABLA };
    if (errIns.code === "23505") return { ok: true, mensaje: "Este premio ya estaba asignado." };
    console.error("asignarPremio", errIns.message);
    return { ok: false, mensaje: "No pudimos asignar el premio. Intenta de nuevo." };
  }
  // 8 · Aviso inmediato al asesor premiado (D-45): solo su puesto, sin compararlo con nadie.
  const destino = await usuarioDeAsesor(db, fila.asesor_id);
  if (destino)
    await notificar(db, {
      usuarioId: destino.id,
      tipo: "premio_semanal",
      clave: `premio:${lunes}:${departamentoId}`,
      datos: { puesto, premio: premio.nombre },
      url: destino.codigo ? `/asesor/${destino.codigo}/logros` : "/",
    });
  revalidatePath("/supervisor/ranking");
  revalidatePath("/asesor", "layout");
  return { ok: true, mensaje: `Premio asignado a ${fila.nombre}.` };
}

/** Marca un premio asignado como entregado (con fecha). Solo el supervisor. */
export async function marcarPremioEntregado(_prev: EstadoPremio, formData: FormData): Promise<EstadoPremio> {
  const perfil = await rolActual();
  if (perfil?.rol !== "admin") return { ok: false, mensaje: "Solo el supervisor puede marcar premios como entregados." };
  const id = formData.get("premio");
  if (typeof id !== "string" || !UUID.test(id)) return { ok: false, mensaje: "Premio no válido." };
  const db = crearClienteAdmin();
  if (!db) return { ok: false, mensaje: "El servidor no tiene configurada la llave para guardar." };
  const { data, error } = await db
    .from("premios_semanales")
    .update({ estado: "entregado", entregado_en: new Date().toISOString() })
    .eq("id", id)
    .eq("estado", "asignado")
    .select("id");
  if (error) {
    if (esSinTabla(error)) return { ok: false, mensaje: SIN_TABLA };
    console.error("marcarPremioEntregado", error.message);
    return { ok: false, mensaje: "No pudimos guardar. Intenta de nuevo." };
  }
  if (!data?.length) return { ok: true, mensaje: "Este premio ya estaba entregado." };
  revalidatePath("/supervisor/ranking");
  revalidatePath("/asesor", "layout");
  return { ok: true, mensaje: "Premio marcado como entregado." };
}
