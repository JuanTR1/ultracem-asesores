/**
 * Prueba de la migración 0005 (notificaciones) en PGlite. pg_cron y pg_net no existen aquí: la
 * migración los omite con un aviso, y Vault se imita con una tabla vacía.
 */
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const MIG = (n: string) => readFileSync(new URL(`../../../supabase/migrations/${n}`, import.meta.url), "utf8");
let db: PGlite;
const U = "00000000-0000-4000-8000-00000000aa01";

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;
    create schema storage;
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create schema vault;
    create table vault.decrypted_secrets (name text, decrypted_secret text);
    create schema extensions;
  `);
  for (const m of ["0001_esquema.sql", "0002_guardar_meta_atomica.sql", "0003_ranking.sql", "0004_catalogo.sql", "0005_notificaciones.sql"]) await db.exec(MIG(m));
  await db.exec(MIG("0005_notificaciones.sql")); // idempotente
  await db.query("insert into auth.users (id) values ($1)", [U]);
}, 60000);
afterAll(async () => db?.close());

describe("migración 0005: notificaciones", () => {
  it("una misma clave no se repite el mismo día para el mismo usuario", async () => {
    const ins = (fecha: string) =>
      db.query("insert into public.notificaciones (usuario_id, tipo, clave, fecha, titulo, cuerpo) values ($1, 'tarea_lista', 'tarea_lista', $2, 'Hola', 'Tu tarea') on conflict do nothing returning id", [U, fecha]);
    expect((await ins("2026-10-22")).rows.length).toBe(1);
    expect((await ins("2026-10-22")).rows.length).toBe(0);
    expect((await ins("2026-10-23")).rows.length).toBe(1);
  });
  it("valida el tipo y que la URL sea interna", async () => {
    await expect(db.query("insert into public.notificaciones (usuario_id, tipo, clave, fecha, titulo, cuerpo) values ($1, 'spam', 'x', '2026-10-22', 'a', 'b')", [U])).rejects.toThrow();
    await expect(db.query("insert into public.notificaciones (usuario_id, tipo, clave, fecha, titulo, cuerpo, url) values ($1, 'prueba', 'y', '2026-10-22', 'a', 'b', 'https://otro.sitio')", [U])).rejects.toThrow();
  });
  it("las suscripciones exigen https y endpoint único", async () => {
    await db.query("insert into public.push_suscripciones (usuario_id, endpoint, p256dh, auth) values ($1, 'https://push.ejemplo/1', 'k', 'a')", [U]);
    await expect(db.query("insert into public.push_suscripciones (usuario_id, endpoint, p256dh, auth) values ($1, 'https://push.ejemplo/1', 'k', 'a')", [U])).rejects.toThrow();
    await expect(db.query("insert into public.push_suscripciones (usuario_id, endpoint, p256dh, auth) values ($1, 'http://inseguro', 'k', 'a')", [U])).rejects.toThrow();
  });
  it("el reloj sin secretos en Vault no llama a nada; un tipo raro se rechaza", async () => {
    const r = await db.query<{ id: number | null }>("select public.llamar_cron_notificaciones('manana') as id");
    expect(r.rows[0].id).toBeNull();
    await expect(db.query("select public.llamar_cron_notificaciones('borrar')")).rejects.toThrow(/no válido/);
  });
  it("el rol authenticated no puede llamar la función del reloj", async () => {
    const r = await db.query<{ ok: boolean }>("select has_function_privilege('authenticated', 'public.llamar_cron_notificaciones(text)', 'execute') as ok");
    expect(r.rows[0].ok).toBe(false);
  });
});
