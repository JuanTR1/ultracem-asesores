/**
 * Prueba de la migración 0004 (catálogo y canjes) en PGlite: el canje atómico valida nivel,
 * saldo, límite por periodo, cupo de equipo y premio activo; un rechazo devuelve el saldo.
 * Se cargan 0001–0004 sobre un esquema mínimo que imita a Supabase (auth, roles, storage).
 */
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const MIG = (n: string) => readFileSync(new URL(`../../../supabase/migrations/${n}`, import.meta.url), "utf8");
let db: PGlite;

const ASESOR = "00000000-0000-4000-8000-0000000000a1";
const OTRO = "00000000-0000-4000-8000-0000000000a2";
const AHORA = "2026-10-22T15:00:00Z";

async function premio(clave: string) {
  const r = await db.query<{ id: string }>("select id from public.premios_catalogo where clave = $1", [clave]);
  return r.rows[0].id;
}
async function canjear(asesor: string, clave: string, ahora = AHORA) {
  const r = await db.query<{ r: { ok: boolean; codigo: string; saldo?: number; canje_id?: string } }>(
    "select public.canjear_premio($1, $2, $3) as r",
    [asesor, await premio(clave), ahora],
  );
  return r.rows[0].r;
}
async function darPuntos(asesor: string, puntos: number) {
  await db.query("insert into public.puntos_eventos (asesor_id, fecha, accion, puntos) values ($1, '2026-07-31', 'ajuste_muestra', $2)", [asesor, puntos]);
}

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
  for (const m of ["0001_esquema.sql", "0002_guardar_meta_atomica.sql", "0003_ranking.sql", "0004_catalogo.sql", "0006_canje_directo.sql"]) await db.exec(MIG(m));
  await db.exec(MIG("0004_catalogo.sql")); // idempotente
  await db.exec(MIG("0006_canje_directo.sql")); // idempotente (y vuelve a dejar el canje directo)
  const dep = "00000000-0000-4000-8000-0000000000d1";
  await db.query("insert into public.departamentos (id, codigo, nombre, capital, participacion_objetivo) values ($1, 'BOL', 'Bolívar', 'Cartagena', 0.25)", [dep]);
  for (const [id, cod] of [[ASESOR, "A01"], [OTRO, "A03"]])
    await db.query("insert into public.asesores (id, codigo, nombre, departamento_id, participacion_objetivo, clientes_objetivo) values ($1, $2, $2, $3, 0.2, 40)", [id, cod, dep]);
}, 60000);
afterAll(async () => db?.close());

describe("migración 0004: catálogo y canjes", () => {
  it("recalibra los niveles, crea el bucket y siembra 26 premios sin duplicar", async () => {
    const n = await db.query<{ puntos_min: number }>("select puntos_min from public.niveles order by orden");
    expect(n.rows.map((r) => r.puntos_min)).toEqual([0, 1000, 3000, 6000, 10000]);
    const c = await db.query<{ n: number }>("select count(*)::int as n from public.premios_catalogo");
    expect(c.rows[0].n).toBe(26);
    const b = await db.query<{ file_size_limit: number }>("select file_size_limit from storage.buckets where id = 'premios'");
    expect(Number(b.rows[0].file_size_limit)).toBe(2097152);
  });

  it("valida nivel y saldo; canjear no baja el nivel", async () => {
    expect((await canjear(ASESOR, "llavero")).codigo).toBe("saldo"); // 0 puntos
    await darPuntos(ASESOR, 1200); // junior
    expect((await canjear(ASESOR, "camiseta")).codigo).toBe("nivel"); // nivel 3
    const r = await canjear(ASESOR, "gorra"); // nivel 2, 400
    expect(r.ok).toBe(true);
    expect(r.saldo).toBe(800);
    // 0006: el canje queda confirmado al instante, sin aprobación del supervisor (D-48).
    const est = await db.query<{ estado: string }>("select estado from public.canjes where id = $1", [r.canje_id]);
    expect(est.rows[0].estado).toBe("aprobado");
    // El nivel se calcula con los acumulados (1.200): sigue en junior aunque el saldo sea 800.
    const lvl = await db.query<{ o: number }>(
      "select max(orden) as o from public.niveles where puntos_min <= (select sum(puntos) from public.puntos_eventos where asesor_id = $1)",
      [ASESOR],
    );
    expect(lvl.rows[0].o).toBe(2);
  });

  it("respeta el límite por asesor del periodo y lo reabre en el periodo siguiente", async () => {
    expect((await canjear(ASESOR, "gorra")).codigo).toBe("limite"); // 1 por mes
    expect((await canjear(ASESOR, "gorra", "2026-11-02T15:00:00Z")).ok).toBe(true);
  });

  it("dos canjes seguidos del mismo premio: el segundo no pasa (sin doble canje)", async () => {
    await darPuntos(OTRO, 6500); // senior
    const [a, b] = [await canjear(OTRO, "soporte-celular"), await canjear(OTRO, "soporte-celular")]; // 1 en total
    expect(a.ok).toBe(true);
    expect(b.codigo).toBe("limite");
  });

  it("cupo de equipo por mes: se agota y se libera si se rechaza un canje", async () => {
    await db.query("update public.premios_catalogo set cupo_equipo_mes = 1 where clave = 'cemento-obra'");
    const a = await canjear(OTRO, "cemento-obra");
    expect(a.ok).toBe(true);
    await darPuntos(ASESOR, 6000);
    expect((await canjear(ASESOR, "cemento-obra")).codigo).toBe("agotado");
    await db.query("update public.canjes set estado = 'rechazado', motivo = 'Sin stock' where id = $1", [a.canje_id]);
    expect((await canjear(ASESOR, "cemento-obra")).ok).toBe(true);
  });

  it("un rechazo devuelve el saldo y un premio pausado no se canjea", async () => {
    const saldo = async () =>
      (
        await db.query<{ s: number }>(
          "select (select coalesce(sum(puntos),0) from public.puntos_eventos where asesor_id = $1) - (select coalesce(sum(puntos),0) from public.canjes where asesor_id = $1 and estado <> 'rechazado') as s",
          [OTRO],
        )
      ).rows[0].s;
    const antes = Number(await saldo());
    const c = await canjear(OTRO, "tula");
    expect(Number(await saldo())).toBe(antes - 900);
    await db.query("update public.canjes set estado = 'rechazado', motivo = 'Sin talla' where id = $1", [c.canje_id]);
    expect(Number(await saldo())).toBe(antes);
    await db.query("update public.premios_catalogo set estado = 'pausado' where clave = 'mug'");
    expect((await canjear(OTRO, "mug")).codigo).toBe("pausado");
  });

  it("el rol authenticated no puede ejecutar el canje directo", async () => {
    const r = await db.query<{ ok: boolean }>("select has_function_privilege('authenticated', 'public.canjear_premio(uuid, uuid, timestamptz)', 'execute') as ok");
    expect(r.rows[0].ok).toBe(false);
  });
});
