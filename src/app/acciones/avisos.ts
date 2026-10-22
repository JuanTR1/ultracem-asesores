"use server";

import { revalidatePath } from "next/cache";
import { TIPOS_ASESOR, TIPOS_SUPERVISOR } from "@/lib/notificaciones/reglas";
import { notificar, pushConfigurado } from "@/lib/notificaciones/servidor";
import { crearClienteAdmin } from "@/lib/supabase/admin";
import { obtenerSesion } from "@/lib/supabase/sesion";

/** Acciones de la campanita y de las preferencias de avisos (D-45). Escribe solo el servidor. */

export type Avisito = { id: string; titulo: string; cuerpo: string; url: string | null; leida: boolean; creada_en: string };
const esSinTabla = (e: { code?: string } | null | undefined) => e?.code === "42P01" || e?.code === "PGRST205";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function usuario() {
  const s = await obtenerSesion();
  return s.estado === "con-sesion" ? s.perfil : null;
}

export async function leerAvisos(): Promise<{ disponible: boolean; avisos: Avisito[]; noLeidas: number }> {
  const p = await usuario();
  const db = crearClienteAdmin();
  if (!p || !db) return { disponible: false, avisos: [], noLeidas: 0 };
  const { data, error } = await db.from("notificaciones").select("id, titulo, cuerpo, url, leida, creada_en").eq("usuario_id", p.id).order("creada_en", { ascending: false }).limit(30);
  if (esSinTabla(error)) return { disponible: false, avisos: [], noLeidas: 0 };
  if (error) return { disponible: true, avisos: [], noLeidas: 0 };
  const avisos = (data ?? []) as Avisito[];
  return { disponible: true, avisos, noLeidas: avisos.filter((a) => !a.leida).length };
}

export async function marcarLeidas(ids?: string[]): Promise<{ ok: boolean }> {
  const p = await usuario();
  const db = crearClienteAdmin();
  if (!p || !db) return { ok: false };
  let q = db.from("notificaciones").update({ leida: true }).eq("usuario_id", p.id).eq("leida", false);
  if (ids?.length) {
    const validos = ids.filter((i) => UUID.test(i)).slice(0, 50);
    if (!validos.length) return { ok: false };
    q = q.in("id", validos);
  }
  const { error } = await q;
  return { ok: !error };
}

export async function guardarSuscripcion(sub: { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } }, agente?: string): Promise<{ ok: boolean; mensaje?: string }> {
  const p = await usuario();
  const db = crearClienteAdmin();
  if (!p || !db) return { ok: false, mensaje: "Inicia sesión de nuevo." };
  const endpoint = typeof sub?.endpoint === "string" ? sub.endpoint : "";
  const p256dh = typeof sub?.keys?.p256dh === "string" ? sub.keys.p256dh : "";
  const auth = typeof sub?.keys?.auth === "string" ? sub.keys.auth : "";
  if (!/^https:\/\/[^\s]{10,1000}$/.test(endpoint) || !/^[\w-]{20,200}$/.test(p256dh) || !/^[\w-]{8,100}$/.test(auth)) return { ok: false, mensaje: "La suscripción del navegador no es válida." };
  const { error } = await db
    .from("push_suscripciones")
    .upsert({ usuario_id: p.id, endpoint, p256dh, auth, agente: typeof agente === "string" ? agente.slice(0, 300) : null }, { onConflict: "endpoint" });
  if (esSinTabla(error)) return { ok: false, mensaje: "Los avisos estarán disponibles cuando se aplique la migración 0005." };
  if (error) return { ok: false, mensaje: "No pudimos guardar tu dispositivo. Intenta de nuevo." };
  return { ok: true };
}

export async function borrarSuscripcion(endpoint: string): Promise<{ ok: boolean }> {
  const p = await usuario();
  const db = crearClienteAdmin();
  if (!p || !db || typeof endpoint !== "string") return { ok: false };
  const { error } = await db.from("push_suscripciones").delete().eq("usuario_id", p.id).eq("endpoint", endpoint);
  return { ok: !error };
}

export type EstadoPreferencias = { ok?: boolean; mensaje?: string };

/** «Pausar todo» y los tipos activos (casillas «tipo_<clave>»); lo no marcado queda silenciado. */
export async function guardarPreferencias(_prev: EstadoPreferencias, fd: FormData): Promise<EstadoPreferencias> {
  const p = await usuario();
  const db = crearClienteAdmin();
  if (!p || !db) return { ok: false, mensaje: "Inicia sesión de nuevo." };
  const tipos = p.rol === "admin" ? TIPOS_SUPERVISOR : TIPOS_ASESOR;
  const silenciados = tipos.filter((t) => fd.get(`tipo_${t}`) !== "on");
  const { error } = await db.from("notif_preferencias").upsert({ usuario_id: p.id, pausado: fd.get("pausado") === "on", silenciados, actualizado_en: new Date().toISOString() }, { onConflict: "usuario_id" });
  if (esSinTabla(error)) return { ok: false, mensaje: "Los avisos estarán disponibles cuando se aplique la migración 0005." };
  if (error) return { ok: false, mensaje: "No pudimos guardar. Intenta de nuevo." };
  revalidatePath("/", "layout");
  return { ok: true, mensaje: "Listo. Cemi te avisará como elegiste." };
}

/** Aviso de prueba al propio usuario (campanita y, si hay llaves y permiso, push). */
export async function enviarPrueba(): Promise<{ ok: boolean; mensaje: string }> {
  const p = await usuario();
  const db = crearClienteAdmin();
  if (!p || !db) return { ok: false, mensaje: "Inicia sesión de nuevo." };
  const r = await notificar(db, { usuarioId: p.id, tipo: "prueba", clave: `prueba:${Date.now()}`, url: "/" });
  if (r.motivo === "sin_migracion") return { ok: false, mensaje: "Los avisos estarán disponibles cuando se aplique la migración 0005." };
  if (!r.guardado) return { ok: false, mensaje: "No pudimos crear el aviso de prueba." };
  revalidatePath("/", "layout");
  if (!pushConfigurado()) return { ok: true, mensaje: "Aviso de prueba en la campanita. El push del navegador no está configurado (faltan las llaves VAPID)." };
  return { ok: true, mensaje: r.push > 0 ? `Aviso enviado a ${r.push} ${r.push === 1 ? "dispositivo" : "dispositivos"} y a la campanita.` : "Aviso en la campanita. Activa los avisos del navegador en este dispositivo para recibir el push." };
}
