import { NextResponse, type NextRequest } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { nivelDe, type Nivel } from "@/lib/calculos/gamificacion";
import { cercaDeNivel, fechaBogota } from "@/lib/notificaciones/reglas";
import { notificar } from "@/lib/notificaciones/servidor";
import { crearClienteAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Reloj de los avisos de Cemi (D-45). Lo llama Supabase (pg_cron + pg_net) con
 * «Authorization: Bearer CRON_SECRET». Corridas (hora de Bogotá, lunes a sábado):
 * - manana (7:30): 1 tarea lista.
 * - mediodia (12:00): 4 cerca de subir de nivel, 5 premio al alcance; supervisor: 11 canjes por aprobar.
 * - tarde (16:00): 3 racha en riesgo (sin misiones hoy).
 * - lunes (8:00): supervisor: 12 semana cerrada → asignar premios.
 * Las reglas de tope, horario, duplicados y preferencias las aplica notificar().
 */
type Perfil = { id: string; nombre: string; rol: string; asesor_id: string | null; codigo: string | null };

async function todo<T>(consulta: (d: number, h: number) => PromiseLike<{ data: unknown[] | null; error: { message: string } | null }>): Promise<T[]> {
  const out: T[] = [];
  for (let d = 0; ; d += 1000) {
    const { data, error } = await consulta(d, d + 999);
    if (error) throw new Error(error.message);
    out.push(...((data ?? []) as T[]));
    if (!data || data.length < 1000) return out;
  }
}

async function perfiles(db: SupabaseClient): Promise<Perfil[]> {
  const filas = await todo<{ id: string; nombre: string; rol: string; asesor_id: string | null; asesores: { codigo: string } | { codigo: string }[] | null }>((d, h) =>
    db.from("perfiles").select("id, nombre, rol, asesor_id, asesores(codigo)").order("id").range(d, h),
  );
  return filas.map((f) => ({ ...f, codigo: (Array.isArray(f.asesores) ? f.asesores[0]?.codigo : f.asesores?.codigo) ?? null }));
}

/** Misiones de hoy por asesor: total y hechas. */
async function tareasHoy(db: SupabaseClient, hoy: string) {
  const { data, error } = await db.from("tareas_dia").select("asesor_id, tarea_items(estado)").eq("fecha", hoy);
  if (error) throw new Error(error.message);
  return new Map(((data ?? []) as { asesor_id: string; tarea_items: { estado: string }[] }[]).map((t) => [t.asesor_id, { total: t.tarea_items.length, hechas: t.tarea_items.filter((i) => i.estado === "hecha").length }]));
}

export async function GET(req: NextRequest) {
  return correr(req);
}
export async function POST(req: NextRequest) {
  return correr(req);
}

async function correr(req: NextRequest) {
  const secreto = process.env.CRON_SECRET?.trim();
  if (!secreto || req.headers.get("authorization") !== `Bearer ${secreto}`) return NextResponse.json({ ok: false, error: "no autorizado" }, { status: 401 });
  const tipo = req.nextUrl.searchParams.get("tipo");
  if (!["manana", "mediodia", "tarde", "lunes"].includes(tipo ?? "")) return NextResponse.json({ ok: false, error: "tipo no válido" }, { status: 400 });
  const db = crearClienteAdmin();
  if (!db) return NextResponse.json({ ok: false, error: "sin configurar" }, { status: 503 });

  const ahora = new Date();
  const hoy = fechaBogota(ahora);
  const cuenta = { guardados: 0, push: 0, omitidos: 0 };
  const sumar = (r: { guardado: boolean; push: number }) => {
    if (r.guardado) cuenta.guardados++;
    else cuenta.omitidos++;
    cuenta.push += r.push;
  };
  try {
    const gente = await perfiles(db);
    const asesores = gente.filter((p) => p.rol === "asesor" && p.asesor_id && p.codigo);
    const admins = gente.filter((p) => p.rol === "admin");

    if (tipo === "manana" || tipo === "tarde") {
      const tareas = await tareasHoy(db, hoy);
      for (const p of asesores) {
        const t = tareas.get(p.asesor_id!);
        if (!t || t.total === 0) continue;
        if (tipo === "manana") sumar(await notificar(db, { usuarioId: p.id, tipo: "tarea_lista", datos: { nombre: p.nombre, misiones: t.total }, url: `/asesor/${p.codigo}/tarea`, ahora }));
        else if (t.hechas === 0) sumar(await notificar(db, { usuarioId: p.id, tipo: "racha_riesgo", datos: { nombre: p.nombre }, url: `/asesor/${p.codigo}/tarea`, ahora }));
      }
    }

    if (tipo === "mediodia") {
      const [niveles, puntos, canjes, premios] = await Promise.all([
        db.from("niveles").select("orden, nombre, puntos_min, premio_simbolico").order("orden"),
        todo<{ asesor_id: string; puntos: number }>((d, h) => db.from("puntos_eventos").select("id, asesor_id, puntos").order("id").range(d, h)),
        db.from("canjes").select("asesor_id, premio_id, puntos, estado"),
        db.from("premios_catalogo").select("id, nombre, puntos, nivel_min").eq("estado", "activo").order("puntos"),
      ]);
      const lista = (niveles.data ?? []) as Nivel[];
      const acumulados = new Map<string, number>();
      for (const e of puntos) acumulados.set(e.asesor_id, (acumulados.get(e.asesor_id) ?? 0) + Number(e.puntos));
      const vivos = ((canjes.data ?? []) as { asesor_id: string; premio_id: string; puntos: number; estado: string }[]).filter((c) => c.estado !== "rechazado");
      for (const p of asesores) {
        const acum = acumulados.get(p.asesor_id!) ?? 0;
        const n = nivelDe(acum, lista);
        if (n && cercaDeNivel(n.faltan) && n.siguiente)
          sumar(await notificar(db, { usuarioId: p.id, tipo: "cerca_nivel", datos: { nombre: p.nombre, puntos: n.faltan!, nivel: n.siguiente.nombre }, url: `/asesor/${p.codigo}/logros`, ahora }));
        if (!premios.error && n) {
          const mios = vivos.filter((c) => c.asesor_id === p.asesor_id);
          const saldo = acum - mios.reduce((s, c) => s + Number(c.puntos), 0);
          const premio = ((premios.data ?? []) as { id: string; nombre: string; puntos: number; nivel_min: number }[]).find(
            (x) => x.nivel_min <= n.actual.orden && Number(x.puntos) <= saldo && !mios.some((c) => c.premio_id === x.id),
          );
          if (premio) sumar(await notificar(db, { usuarioId: p.id, tipo: "premio_alcance", clave: `premio_alcance:${premio.id}`, datos: { nombre: p.nombre, premio: premio.nombre }, url: `/asesor/${p.codigo}/canjear`, ahora }));
        }
      }
      const pendientes = ((canjes.data ?? []) as { estado: string }[]).filter((c) => c.estado === "en_revision").length;
      if (pendientes > 0)
        for (const a of admins) sumar(await notificar(db, { usuarioId: a.id, tipo: "canjes_pendientes", datos: { cantidad: pendientes }, url: "/supervisor/premios/canjes", ahora }));
    }

    if (tipo === "lunes") for (const a of admins) sumar(await notificar(db, { usuarioId: a.id, tipo: "asignar_premios", url: "/supervisor/ranking", ahora }));

    return NextResponse.json({ ok: true, tipo, fecha: hoy, ...cuenta }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("[avisos] cron", tipo, e instanceof Error ? e.message : e);
    return NextResponse.json({ ok: false, error: "no se pudo correr" }, { status: 500 });
  }
}
