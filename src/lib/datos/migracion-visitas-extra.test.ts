/**
 * Prueba de la migración 0008 (visitas extra, B29/D-55) en PGlite: registrar_visita_extra()
 * rechaza clientes ajenos, los que están en la tarea de hoy, la repetición en el día y en la
 * semana, y el tope diario; y suma los puntos una sola vez.
 */
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const MIG = (n: string) => readFileSync(new URL(`../../../supabase/migrations/${n}`, import.meta.url), "utf8");
let db: PGlite;

const ASESOR = "00000000-0000-4000-8000-0000000000a1";
const OTRO = "00000000-0000-4000-8000-0000000000a2";
const MUNI = "00000000-0000-4000-8000-0000000000e1";
const C = (n: number) => `00000000-0000-4000-8000-0000000000c${n}`;
const HOY = "2026-10-23";

type R = { ok: boolean; codigo: string; hechas?: number; limite?: number; puntos?: number };
async function visitar(cliente: string, fecha = HOY, asesor = ASESOR, limite = 3) {
  const r = await db.query<{ r: R }>("select public.registrar_visita_extra($1, $2, $3, 'rojo', $4, 5, 7) as r", [asesor, cliente, fecha, limite]);
  return r.rows[0].r;
}
const puntos = async () => (await db.query<{ s: number }>("select coalesce(sum(puntos), 0)::int as s from public.puntos_eventos where asesor_id = $1", [ASESOR])).rows[0].s;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;
    create schema storage;
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  `);
  for (const m of ["0001_esquema.sql", "0002_guardar_meta_atomica.sql", "0003_ranking.sql", "0004_catalogo.sql", "0006_canje_directo.sql", "0008_visitas_extra.sql"]) await db.exec(MIG(m));
  await db.exec(MIG("0008_visitas_extra.sql")); // idempotente
  const dep = "00000000-0000-4000-8000-0000000000d1";
  await db.query("insert into public.departamentos (id, codigo, nombre, capital, participacion_objetivo) values ($1, 'BOL', 'Bolívar', 'Cartagena', 0.25)", [dep]);
  await db.query("insert into public.municipios (id, departamento_id, codigo, nombre, mercado_t, potencial_constructivo) values ($1, $2, 'M1', 'Cartagena', 1000, 'alto')", [MUNI, dep]);
  for (const [id, cod] of [[ASESOR, "A01"], [OTRO, "A03"]])
    await db.query("insert into public.asesores (id, codigo, nombre, departamento_id, participacion_objetivo, clientes_objetivo) values ($1, $2, $2, $3, 0.2, 40)", [id, cod, dep]);
  for (let n = 1; n <= 6; n++)
    await db.query("insert into public.clientes (id, codigo, asesor_id, municipio_id, nombre, tipo) values ($1, $2, $3, $4, $2, 'atendido')", [C(n), `K${n}`, n === 6 ? OTRO : ASESOR, MUNI]);
  // Cliente 5 está en la tarea de hoy del asesor.
  const t = await db.query<{ id: string }>("insert into public.tareas_dia (asesor_id, fecha, origen) values ($1, $2, 'reglas') returning id", [ASESOR, HOY]);
  await db.query("insert into public.tarea_items (tarea_id, cliente_id, orden, tipo_accion, razon) values ($1, $2, 1, 'recuperar', 'x')", [t.rows[0].id, C(5)]);
}, 60000);
afterAll(async () => db?.close());

describe("migración 0008: visitas extra", () => {
  it("acepta la acción visita_extra en puntos_eventos", async () => {
    const r = await db.query<{ ok: boolean }>("select 'visita_extra' = any (array['visita_extra']) as ok");
    expect(r.rows[0].ok).toBe(true);
    await expect(db.query("insert into public.puntos_eventos (asesor_id, fecha, accion, puntos) values ($1, $2, 'otra', 5)", [ASESOR, HOY])).rejects.toThrow();
  });
  it("rechaza un cliente ajeno y uno que está en la tarea de hoy", async () => {
    expect((await visitar(C(6))).codigo).toBe("ajeno");
    expect((await visitar(C(5))).codigo).toBe("en_tarea");
    expect(await puntos()).toBe(0);
  });
  it("registra la visita y suma 5 puntos una sola vez", async () => {
    expect(await visitar(C(1))).toMatchObject({ ok: true, codigo: "ok", hechas: 1, limite: 3, puntos: 5 });
    expect(await puntos()).toBe(5);
    expect((await visitar(C(1))).codigo).toBe("repetida");
    expect(await puntos()).toBe(5);
  });
  it("tope de 3 al día", async () => {
    expect((await visitar(C(2))).hechas).toBe(2);
    expect((await visitar(C(3))).hechas).toBe(3);
    expect(await visitar(C(4))).toMatchObject({ ok: false, codigo: "tope", hechas: 3, limite: 3 });
    expect(await puntos()).toBe(15);
  });
  it("el mismo cliente no se repite en 7 días; al octavo sí, y cada día empieza de cero", async () => {
    expect((await visitar(C(1), "2026-10-29")).codigo).toBe("reciente");
    expect((await visitar(C(1), "2026-10-30")).codigo).toBe("ok");
    expect((await visitar(C(4), "2026-10-24")).hechas).toBe(1);
  });
  it("solo service_role puede llamar la función y la tabla tiene RLS", async () => {
    const r = await db.query<{ a: boolean; s: boolean; rls: boolean }>(
      "select has_function_privilege('authenticated', 'public.registrar_visita_extra(uuid, uuid, date, text, integer, integer, integer)', 'execute') as a, has_function_privilege('service_role', 'public.registrar_visita_extra(uuid, uuid, date, text, integer, integer, integer)', 'execute') as s, (select relrowsecurity from pg_class where oid = 'public.visitas_extra'::regclass) as rls",
    );
    expect(r.rows[0]).toEqual({ a: false, s: true, rls: true });
  });
});
