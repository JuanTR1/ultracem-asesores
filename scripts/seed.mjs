#!/usr/bin/env node
/**
 * Semilla de datos de muestra · Ultracem | Asesores
 *
 * Genera datos coherentes con el PRD (REQUISITOS §3) de forma determinista
 * (semilla aleatoria fija) y los carga en Supabase con la service_role key.
 *
 * Uso:
 *   node scripts/seed.mjs --dry-run   -> genera y verifica las cifras SIN tocar Supabase
 *   node scripts/seed.mjs             -> crea usuarios de demo y carga (upsert) los datos
 *
 * Variables (en .env.local o en el entorno; nunca en git):
 *   NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SEED_DEMO_PASSWORD
 *
 * Es idempotente: los ids son deterministas y se hace upsert, así que correrla dos
 * veces no duplica filas.
 */
import {
  PARAMETROS, NIVELES, departamentos, municipios, asesoresRows, asesorMunicipios, clientes, ventas, usuarios, puntosEventos, verificar,
} from "./semilla/generar.mjs";

const DRY_RUN = process.argv.includes("--dry-run");

verificar();

if (DRY_RUN) process.exit(0);

// ---------------------------------------------------------------------------
// 7) Carga en Supabase
// ---------------------------------------------------------------------------
try { process.loadEnvFile(".env.local"); } catch { /* opcional */ }
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY;
const PASSWORD = process.env.SEED_DEMO_PASSWORD;
if (!URL || !SERVICE) {
  console.error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY (en .env.local o en el entorno).");
  process.exit(1);
}
if (!PASSWORD || PASSWORD.length < 8) {
  console.error("Falta SEED_DEMO_PASSWORD (mínimo 8 caracteres): es la contraseña común de los usuarios de demo.");
  process.exit(1);
}

const { createClient } = await import("@supabase/supabase-js");
const db = createClient(URL, SERVICE, { auth: { persistSession: false, autoRefreshToken: false } });
const limpiar = (rows) => rows.map((r) => Object.fromEntries(Object.entries(r).filter(([k]) => !k.startsWith("_"))));

async function upsert(tabla, rows, onConflict) {
  const data = limpiar(rows);
  for (let i = 0; i < data.length; i += 500) {
    const { error } = await db.from(tabla).upsert(data.slice(i, i + 500), { onConflict });
    if (error) throw new Error(`${tabla}: ${error.message}`);
  }
  console.log(`  ${tabla}: ${data.length} filas`);
}

console.log("== Cargando en Supabase ==");
await upsert("parametros", PARAMETROS.map(([clave, valor, descripcion]) => ({ clave, valor, descripcion })), "clave");
await upsert("niveles", NIVELES, "orden");
await upsert("departamentos", departamentos, "id");
await upsert("municipios", municipios, "id");
await upsert("asesores", asesoresRows, "id");
await upsert("asesor_municipios", asesorMunicipios, "asesor_id,municipio_id");
await upsert("clientes", clientes, "id");
await upsert("ventas", ventas, "cliente_id,periodo");

// Usuarios de Auth (idempotente: si existe, se actualiza la contraseña).
// IMPORTANTE: @ultracem.com es el dominio real del cliente. Solo se usan auth.admin.createUser con
// email_confirm: true (el correo queda confirmado y Supabase NO envía confirmación) y
// auth.admin.updateUserById (no envía correos). Nunca usar inviteUserByEmail, generateLink,
// resetPasswordForEmail ni signUp aquí: esos sí envían correos.
const existentes = new Map();
for (let page = 1; page < 20; page++) {
  const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
  if (error) throw new Error(`auth.listUsers: ${error.message}`);
  data.users.forEach((u) => existentes.set(u.email, u.id));
  if (data.users.length < 200) break;
}
const perfiles = [];
for (const u of usuarios) {
  let id = existentes.get(u.email);
  if (id) {
    const { error } = await db.auth.admin.updateUserById(id, { password: PASSWORD, user_metadata: { nombre: u.nombre } });
    if (error) throw new Error(`auth.updateUser ${u.email}: ${error.message}`);
  } else {
    const { data, error } = await db.auth.admin.createUser({ email: u.email, password: PASSWORD, email_confirm: true, user_metadata: { nombre: u.nombre } });
    if (error) throw new Error(`auth.createUser ${u.email}: ${error.message}`);
    id = data.user.id;
  }
  perfiles.push({ id, nombre: u.nombre, email: u.email, rol: u.rol, asesor_id: u.asesor_id });
}
console.log(`  auth.users: ${perfiles.length} usuarios de demo`);
await upsert("perfiles", perfiles, "id");
await upsert("puntos_eventos", puntosEventos, "id");
console.log("Listo. Usuarios: admin@ultracem.com y nombre.apellido@ultracem.com (contraseña: SEED_DEMO_PASSWORD).");
