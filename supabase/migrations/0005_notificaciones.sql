-- =============================================================================
-- Ultracem | Asesores · 0005: notificaciones de Cemi (B19, D-45)
-- - push_suscripciones: dispositivos con Web Push de cada usuario.
-- - notificaciones: historial de la campanita (una fila por aviso; sin duplicar la misma clave
--   el mismo día para el mismo usuario).
-- - notif_preferencias: pausar todo o silenciar tipos.
-- - Reloj: pg_cron + pg_net llaman a /api/cron/notificaciones con el secreto en la cabecera.
--   La URL de la app y el secreto NO están aquí: se leen de Supabase Vault (app_url, cron_secret).
-- Aplicar en Supabase → SQL Editor después de 0001–0004. Idempotente.
-- =============================================================================

create table if not exists public.push_suscripciones (
  id          uuid primary key default gen_random_uuid(),
  usuario_id  uuid not null references auth.users(id) on delete cascade,
  endpoint    text not null unique check (endpoint ~ '^https://'),
  p256dh      text not null,
  auth        text not null,
  agente      text check (agente is null or char_length(agente) <= 300),
  creada_en   timestamptz not null default now()
);
create index if not exists push_suscripciones_usuario_idx on public.push_suscripciones(usuario_id);

create table if not exists public.notificaciones (
  id          uuid primary key default gen_random_uuid(),
  usuario_id  uuid not null references auth.users(id) on delete cascade,
  tipo        text not null check (tipo in ('tarea_lista','racha_riesgo','cerca_nivel','premio_alcance','canje_estado','premio_semanal','canjes_pendientes','asignar_premios','prueba')),
  clave       text not null check (char_length(clave) between 1 and 120),
  fecha       date not null,                       -- día de Bogotá
  titulo      text not null check (char_length(titulo) between 1 and 120),
  cuerpo      text not null check (char_length(cuerpo) between 1 and 300),
  url         text check (url is null or url ~ '^/'),
  push        boolean not null default false,       -- se intentó enviar por Web Push
  leida       boolean not null default false,
  creada_en   timestamptz not null default now(),
  unique (usuario_id, fecha, clave)
);
create index if not exists notificaciones_usuario_idx on public.notificaciones(usuario_id, creada_en desc);

create table if not exists public.notif_preferencias (
  usuario_id     uuid primary key references auth.users(id) on delete cascade,
  pausado        boolean not null default false,
  silenciados    text[] not null default '{}',
  actualizado_en timestamptz not null default now()
);

-- RLS: cada usuario lee lo suyo. Sin políticas de escritura: el servidor (service_role) escribe
-- después de validar la sesión (suscribirse, marcar leídas, preferencias).
alter table public.push_suscripciones enable row level security;
alter table public.notificaciones enable row level security;
alter table public.notif_preferencias enable row level security;
drop policy if exists push_suscripciones_select on public.push_suscripciones;
create policy push_suscripciones_select on public.push_suscripciones for select to authenticated using (usuario_id = auth.uid());
drop policy if exists notificaciones_select on public.notificaciones;
create policy notificaciones_select on public.notificaciones for select to authenticated using (usuario_id = auth.uid());
drop policy if exists notif_preferencias_select on public.notif_preferencias;
create policy notif_preferencias_select on public.notif_preferencias for select to authenticated using (usuario_id = auth.uid());

-- -----------------------------------------------------------------------------
-- Llamada del reloj a la app. Lee la URL y el secreto de Vault en cada ejecución.
-- -----------------------------------------------------------------------------
create or replace function public.llamar_cron_notificaciones(p_tipo text)
returns bigint language plpgsql security definer set search_path = public as $$
declare
  v_url text;
  v_secreto text;
  v_id bigint;
begin
  if p_tipo not in ('manana', 'mediodia', 'tarde', 'lunes') then
    raise exception 'tipo de corrida no válido: %', p_tipo;
  end if;
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'app_url';
  select decrypted_secret into v_secreto from vault.decrypted_secrets where name = 'cron_secret';
  if v_url is null or v_secreto is null then
    raise notice 'Faltan los secretos app_url o cron_secret en Vault: no se llamó a la app.';
    return null;
  end if;
  select net.http_post(
    url := rtrim(v_url, '/') || '/api/cron/notificaciones?tipo=' || p_tipo,
    headers := jsonb_build_object('Authorization', 'Bearer ' || v_secreto, 'Content-Type', 'application/json'),
    body := '{}'::jsonb,
    timeout_milliseconds := 55000
  ) into v_id;
  return v_id;
end;
$$;
revoke all on function public.llamar_cron_notificaciones(text) from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- Extensiones y trabajos (solo donde existen: en PGlite o en local sin ellas se omiten).
-- Horas en UTC equivalentes a Bogotá (UTC−5, sin horario de verano):
--   07:30 lun–sáb → 12:30 UTC · 12:00 lun–sáb → 17:00 UTC · 16:00 lun–sáb → 21:00 UTC · lunes 08:00 → 13:00 UTC
-- cron.schedule con el mismo nombre reemplaza el trabajo: correr la migración dos veces no duplica.
-- -----------------------------------------------------------------------------
do $do$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_net') then
    create extension if not exists pg_net with schema extensions;
  end if;
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('ultracem-avisos-manana', '30 12 * * 1-6', $$select public.llamar_cron_notificaciones('manana')$$);
    perform cron.schedule('ultracem-avisos-mediodia', '0 17 * * 1-6', $$select public.llamar_cron_notificaciones('mediodia')$$);
    perform cron.schedule('ultracem-avisos-tarde', '0 21 * * 1-6', $$select public.llamar_cron_notificaciones('tarde')$$);
    perform cron.schedule('ultracem-avisos-lunes', '0 13 * * 1', $$select public.llamar_cron_notificaciones('lunes')$$);
  else
    raise notice 'pg_cron no está disponible: los trabajos de avisos no se programaron.';
  end if;
end
$do$;
