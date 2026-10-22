"use server";

import { revalidatePath } from "next/cache";
import { AVISO_MIGRACION, esSinTabla } from "@/lib/datos/catalogo";
import { crearClienteAdmin } from "@/lib/supabase/admin";
import { obtenerSesion } from "@/lib/supabase/sesion";

export type EstadoCanjeForm = { ok?: boolean; mensaje?: string; premio?: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Canjea un premio del catálogo (D-35). El asesor sale de la sesión, nunca del formulario.
 * Todas las reglas (premio activo, nivel, límite del periodo, cupo del equipo, saldo) se validan
 * dentro de canjear_premio() en una sola transacción con bloqueo: dos clics a la vez no canjean dos veces.
 */
export async function canjearPremio(_prev: EstadoCanjeForm, formData: FormData): Promise<EstadoCanjeForm> {
  const premio = formData.get("premio");
  if (typeof premio !== "string" || !UUID.test(premio)) return { ok: false, mensaje: "Premio no válido." };
  const s = await obtenerSesion();
  if (s.estado !== "con-sesion") return { ok: false, mensaje: "Tu sesión expiró. Vuelve a entrar.", premio };
  if (s.perfil.rol !== "asesor" || !s.perfil.asesor_id) return { ok: false, mensaje: "Solo el asesor puede canjear sus propios puntos.", premio };

  const db = crearClienteAdmin();
  if (!db) return { ok: false, mensaje: "El servidor no tiene configurada la llave para guardar.", premio };
  const { data, error } = await db.rpc("canjear_premio", { p_asesor: s.perfil.asesor_id, p_premio: premio });
  if (error) {
    if (esSinTabla(error)) return { ok: false, mensaje: AVISO_MIGRACION, premio };
    console.error("canjearPremio", error.message);
    return { ok: false, mensaje: "No pudimos registrar el canje. Intenta de nuevo; tus puntos siguen intactos.", premio };
  }
  const r = (data ?? {}) as { ok?: boolean; mensaje?: string };
  if (r.ok) revalidatePath("/asesor", "layout");
  return { ok: Boolean(r.ok), mensaje: r.mensaje ?? (r.ok ? "Canje enviado." : "No se pudo canjear."), premio };
}
