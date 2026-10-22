import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import webpush from "web-push";
import { decidir, elegirMensaje, fechaBogota, semilla, type DatosMensaje, type TipoNotificacion } from "./reglas";

/**
 * Envío de avisos de Cemi (D-45): guarda en la campanita (tabla notificaciones) y, si toca y hay
 * llaves VAPID, manda Web Push a los dispositivos del usuario. Sin llaves, solo campanita.
 * Nunca lanza: un aviso que falla no debe romper la acción que lo disparó.
 */

let vapidListo: boolean | null = null;
function configurarVapid(): boolean {
  if (vapidListo !== null) return vapidListo;
  const publica = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  const privada = process.env.VAPID_PRIVATE_KEY?.trim();
  const sujeto = process.env.VAPID_SUBJECT?.trim();
  try {
    if (publica && privada && sujeto) {
      webpush.setVapidDetails(sujeto, publica, privada);
      vapidListo = true;
    } else vapidListo = false;
  } catch (e) {
    console.error("[avisos] llaves VAPID no válidas", e instanceof Error ? e.message : e);
    vapidListo = false;
  }
  return vapidListo;
}
export const pushConfigurado = () => configurarVapid();

const esSinTabla = (e: { code?: string } | null | undefined) => e?.code === "42P01" || e?.code === "PGRST205";

export type Aviso = { usuarioId: string; tipo: TipoNotificacion; clave?: string; datos?: DatosMensaje; url?: string; ahora?: Date };
export type ResultadoAviso = { guardado: boolean; push: number; motivo: string | null };

export async function notificar(db: SupabaseClient, a: Aviso): Promise<ResultadoAviso> {
  const ahora = a.ahora ?? new Date();
  const fecha = fechaBogota(ahora);
  const clave = a.clave ?? a.tipo;
  try {
    const [prefs, hoy] = await Promise.all([
      db.from("notif_preferencias").select("pausado, silenciados").eq("usuario_id", a.usuarioId).maybeSingle(),
      db.from("notificaciones").select("clave, tipo").eq("usuario_id", a.usuarioId).eq("fecha", fecha),
    ]);
    if (esSinTabla(prefs.error) || esSinTabla(hoy.error)) return { guardado: false, push: 0, motivo: "sin_migracion" };
    if (prefs.error || hoy.error) throw new Error(prefs.error?.message ?? hoy.error?.message);
    const d = decidir({
      tipo: a.tipo,
      clave,
      ahora,
      enviadosHoy: (hoy.data ?? []) as { clave: string; tipo: string }[],
      prefs: { pausado: Boolean(prefs.data?.pausado), silenciados: (prefs.data?.silenciados as string[] | null) ?? [] },
    });
    if (!d.guardar) return { guardado: false, push: 0, motivo: d.motivo };
    const m = elegirMensaje(a.tipo, a.datos ?? {}, semilla(`${a.usuarioId}:${fecha}:${a.tipo}`));
    const { data: fila, error } = await db
      .from("notificaciones")
      .upsert({ usuario_id: a.usuarioId, tipo: a.tipo, clave, fecha, titulo: m.titulo, cuerpo: m.cuerpo, url: a.url ?? null }, { onConflict: "usuario_id,fecha,clave", ignoreDuplicates: true })
      .select("id");
    if (error) throw new Error(error.message);
    if (!fila?.length) return { guardado: false, push: 0, motivo: "duplicado" };
    let enviados = 0;
    if (d.push && configurarVapid()) {
      enviados = await enviarPush(db, a.usuarioId, { titulo: m.titulo, cuerpo: m.cuerpo, url: a.url ?? "/" });
      if (enviados > 0) await db.from("notificaciones").update({ push: true }).eq("id", fila[0].id);
    }
    return { guardado: true, push: enviados, motivo: d.push ? null : d.motivo };
  } catch (e) {
    console.error("[avisos] no se pudo notificar", a.tipo, e instanceof Error ? e.message : e);
    return { guardado: false, push: 0, motivo: "error" };
  }
}

/** Manda el push a todos los dispositivos del usuario; borra las suscripciones vencidas (404/410). */
async function enviarPush(db: SupabaseClient, usuarioId: string, carga: { titulo: string; cuerpo: string; url: string }): Promise<number> {
  const { data } = await db.from("push_suscripciones").select("id, endpoint, p256dh, auth").eq("usuario_id", usuarioId);
  let ok = 0;
  for (const s of data ?? []) {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(carga), { TTL: 6 * 3600, urgency: "normal" });
      ok++;
    } catch (e) {
      const status = (e as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) await db.from("push_suscripciones").delete().eq("id", s.id);
      else console.error("[avisos] push falló", status ?? (e instanceof Error ? e.message : e));
    }
  }
  return ok;
}

/** Usuario (perfil) de un asesor, para avisarle. */
export async function usuarioDeAsesor(db: SupabaseClient, asesorId: string): Promise<{ id: string; nombre: string; codigo: string | null } | null> {
  const { data } = await db.from("perfiles").select("id, nombre, asesores(codigo)").eq("asesor_id", asesorId).maybeSingle();
  if (!data) return null;
  const a = (data as { asesores: { codigo: string } | { codigo: string }[] | null }).asesores;
  return { id: data.id as string, nombre: data.nombre as string, codigo: (Array.isArray(a) ? a[0]?.codigo : a?.codigo) ?? null };
}
