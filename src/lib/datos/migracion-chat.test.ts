/** Prueba de la migración 0007 (límite diario del chat) en PGlite. */
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const MIG = (n: string) => readFileSync(new URL(`../../../supabase/migrations/${n}`, import.meta.url), "utf8");
let db: PGlite;
const U = "00000000-0000-4000-8000-00000000cc01";

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth;
    create table auth.users (id uuid primary key);
  `);
  await db.exec(MIG("0007_chat.sql"));
  await db.exec(MIG("0007_chat.sql")); // idempotente
  await db.query("insert into auth.users (id) values ($1)", [U]);
}, 60000);
afterAll(async () => db?.close());

const contar = async (fecha: string, limite = 3) =>
  (await db.query<{ r: { ok: boolean; mensajes: number; limite: number } }>("select public.chat_contar_mensaje($1, $2, $3) as r", [U, fecha, limite])).rows[0].r;

describe("migración 0007: límite del chat", () => {
  it("cuenta hasta el límite y luego rechaza sin pasarse", async () => {
    expect(await contar("2026-10-23")).toEqual({ ok: true, mensajes: 1, limite: 3 });
    expect((await contar("2026-10-23")).mensajes).toBe(2);
    expect((await contar("2026-10-23")).mensajes).toBe(3);
    expect(await contar("2026-10-23")).toEqual({ ok: false, mensajes: 3, limite: 3 });
    const fila = await db.query<{ mensajes: number }>("select mensajes from public.chat_uso where usuario_id = $1 and fecha = '2026-10-23'", [U]);
    expect(fila.rows[0].mensajes).toBe(3);
  });
  it("cada día empieza de cero", async () => {
    expect(await contar("2026-10-24")).toEqual({ ok: true, mensajes: 1, limite: 3 });
  });
  it("rechaza un límite no válido", async () => {
    await expect(contar("2026-10-25", 0)).rejects.toThrow(/límite no válido/);
  });
  it("solo service_role puede llamar la función", async () => {
    const r = await db.query<{ a: boolean; s: boolean }>(
      "select has_function_privilege('authenticated', 'public.chat_contar_mensaje(uuid, date, integer)', 'execute') as a, has_function_privilege('service_role', 'public.chat_contar_mensaje(uuid, date, integer)', 'execute') as s",
    );
    expect(r.rows[0]).toEqual({ a: false, s: true });
  });
});
