-- =============================================================================
-- Ultracem | Asesores · 0007: límite diario del chat con Cemi (B21, D-50)
-- - chat_uso: cuántos mensajes envió cada usuario cada día (hora de Bogotá). Las conversaciones
--   NO se guardan: viven solo en el navegador.
-- - chat_contar_mensaje(): suma un mensaje solo si no pasa del límite, en una sola sentencia
--   (dos mensajes a la vez no se cuelan por encima del tope).
-- Aplicar en Supabase → SQL Editor después de 0001–0006. Idempotente.
-- =============================================================================

create table if not exists public.chat_uso (
  usuario_id  uuid not null references auth.users(id) on delete cascade,
  fecha       date not null,                       -- día de Bogotá
  mensajes    integer not null default 0 check (mensajes >= 0),
  actualizado_en timestamptz not null default now(),
  primary key (usuario_id, fecha)
);

-- RLS sin políticas: solo el servidor (service_role) lee y escribe, después de validar la sesión.
alter table public.chat_uso enable row level security;

-- Suma un mensaje al día del usuario si aún no llega al límite. Devuelve si se permitió y cuántos lleva.
create or replace function public.chat_contar_mensaje(p_usuario uuid, p_fecha date, p_limite integer)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_total integer;
begin
  if p_limite is null or p_limite < 1 then
    raise exception 'límite no válido';
  end if;
  insert into public.chat_uso as u (usuario_id, fecha, mensajes)
  values (p_usuario, p_fecha, 1)
  on conflict (usuario_id, fecha) do update
     set mensajes = u.mensajes + 1, actualizado_en = now()
   where u.mensajes < p_limite
  returning mensajes into v_total;

  if v_total is null then
    select mensajes into v_total from public.chat_uso where usuario_id = p_usuario and fecha = p_fecha;
    return jsonb_build_object('ok', false, 'mensajes', coalesce(v_total, p_limite), 'limite', p_limite);
  end if;
  return jsonb_build_object('ok', true, 'mensajes', v_total, 'limite', p_limite);
end;
$$;

revoke all on function public.chat_contar_mensaje(uuid, date, integer) from public, anon, authenticated;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.chat_contar_mensaje(uuid, date, integer) to service_role;
  end if;
end $$;
