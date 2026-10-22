#!/usr/bin/env node
/**
 * Puntos de muestra para la demo del catálogo (B14, D-36) · Ultracem | Asesores
 *
 * Lleva a cada asesor a un total de puntos ACUMULADOS objetivo sumando UN evento de ajuste por
 * asesor (accion «ajuste_muestra», es_muestra = true, fecha 2026-07-31: fuera de la racha, de
 * «puntos de hoy» y del ranking semanal). Nunca borra ni cambia eventos reales:
 *   ajuste = objetivo − (puntos del asesor sin contar su ajuste)
 * Si el asesor ya tiene más que el objetivo, su ajuste se quita (queda con sus puntos reales).
 * Idempotente: el ajuste tiene id determinista y se recalcula en cada corrida.
 *
 * Requiere la migración 0004_catalogo.sql aplicada (admite la acción «ajuste_muestra").
 * Uso:
 *   npm run seed:puntos -- --dry-run   -> muestra lo que haría, sin escribir
 *   npm run seed:puntos                -> escribe los ajustes
 * Variables (en .env.local o en el entorno; nunca en git): NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
 */
import { ASESORES, uid } from "./semilla/generar.mjs";

// Distribución pedida: 1 élite, 3 senior, 5 consolidado, 5 junior (Carlos A02 en 2.980, a 20 de
// consolidado para subir en vivo con una visita), 4 en formación.
export const OBJETIVOS = {
  A09: 10500, // élite · Natalia Herrera
  A06: 7600, A12: 6800, A15: 6200, // senior
  A08: 5400, A11: 4700, A14: 4100, A16: 3600, A18: 3200, // consolidado
  A02: 2980, A17: 2600, A05: 2100, A13: 1600, A10: 1150, // junior
  A01: 950, A03: 880, A04: 760, A07: 700, // en formación
};
export const FECHA_AJUSTE = "2026-07-31";

if (Object.keys(OBJETIVOS).length !== ASESORES.length || ASESORES.some((a) => !(a.codigo in OBJETIVOS))) {
  console.error("La tabla de objetivos no cubre a todos los asesores de la semilla.");
  process.exit(1);
}

const DRY_RUN = process.argv.includes("--dry-run");
try { process.loadEnvFile(".env.local"); } catch { /* opcional */ }
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!URL || !SERVICE) {
  console.error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY (en .env.local o en el entorno).");
  process.exit(1);
}
const { createClient } = await import("@supabase/supabase-js");
const db = createClient(URL, SERVICE, { auth: { persistSession: false, autoRefreshToken: false } });

console.log(`== Puntos de muestra ${DRY_RUN ? "(simulación, no escribe)" : ""} ==`);
for (const a of ASESORES) {
  const asesorId = uid(`asesor:${a.codigo}`);
  const ajusteId = uid(`puntos-muestra:${a.codigo}`);
  let otros = 0;
  for (let desde = 0; ; desde += 1000) {
    const { data, error } = await db.from("puntos_eventos").select("id, puntos").eq("asesor_id", asesorId).order("id").range(desde, desde + 999);
    if (error) throw new Error(`puntos_eventos ${a.codigo}: ${error.message}`);
    otros += (data ?? []).filter((e) => e.id !== ajusteId).reduce((s, e) => s + Number(e.puntos), 0);
    if (!data || data.length < 1000) break;
  }
  const objetivo = OBJETIVOS[a.codigo];
  const ajuste = objetivo - otros;
  console.log(`  ${a.codigo} ${a.nombre.padEnd(16)} reales ${String(otros).padStart(6)} → objetivo ${String(objetivo).padStart(6)} · ajuste ${ajuste > 0 ? `+${ajuste}` : "ninguno"}`);
  if (DRY_RUN) continue;
  if (ajuste > 0) {
    const { error } = await db.from("puntos_eventos").upsert(
      { id: ajusteId, asesor_id: asesorId, fecha: FECHA_AJUSTE, accion: "ajuste_muestra", puntos: ajuste, tarea_item_id: null, es_muestra: true },
      { onConflict: "id" },
    );
    if (error) throw new Error(`ajuste ${a.codigo}: ${error.message}${/check/.test(error.message) ? " (¿aplicaste 0004_catalogo.sql?)" : ""}`);
  } else {
    const { error } = await db.from("puntos_eventos").delete().eq("id", ajusteId).eq("accion", "ajuste_muestra");
    if (error) throw new Error(`quitar ajuste ${a.codigo}: ${error.message}`);
  }
}
console.log(DRY_RUN ? "Simulación lista." : "Listo.");
