-- =============================================================================
-- Ultracem | Asesores · 0008: visitas extra desde «Mis clientes» (B29, D-55)
-- - visitas_extra: hasta 3 visitas al día por asesor, fuera de la tarea diaria, a clientes en
--   riesgo, en seguimiento o potenciales que NO estén en la tarea de hoy. Un mismo cliente solo
--   puede recibir una visita extra cada 7 días.
-- - puntos_eventos acepta la acción 'visita_extra' (5 pts, menos que una misión) y enlaza la
--   visita (visita_extra_id, única) para que no se sume dos veces.
-- - registrar_visita_extra(): valida y escribe todo en una sola transacción, con bloqueo por
--   asesor y día (dos envíos a la vez no se cuelan por encima del tope).
-- Aplicar en Supabase → SQL Editor después de 0001–0007. Idempotente.
-- =============================================================================

create table if not exists public.visitas_extra (
  id          uuid primary key default gen_random_uuid(),
  asesor_id   uuid not null references public.asesores(id) on delete cascade,
  cliente_id  uuid not null references public.clientes(id) on delete cascade,
  fecha       date not null,                       -- día de Bogotá
  estado_cliente text not null check (estado_cliente in ('rojo','amarillo','potencial')),
  creada_en   timestamptz not null default now(),
  unique (asesor_id, cliente_id, fecha)
);
create index if not exists visitas_extra_asesor_fecha_idx on public.visitas_extra(asesor_id, fecha);
create index if not exists visitas_extra_cliente_idx on public.visitas_extra(cliente_id, fecha);

-- RLS: el asesor lee las suyas; el supervisor todas. Solo el servidor (service_role) escribe.
alter table public.visitas_extra enable row level security;
drop policy if exists "visitas_extra: asesor lee las suyas" on public.visitas_extra;
create policy "visitas_extra: asesor lee las suyas" on public.visitas_extra
  for select to authenticated using (asesor_id = public.mi_asesor_id() or public.es_admin());

-- Nueva acción de puntos y enlace a la visita (idempotencia).
alter table public.puntos_eventos drop constraint if exists puntos_eventos_accion_check;
alter table public.puntos_eventos add constraint puntos_eventos_accion_check
  check (accion in ('sugerencia_hecha','recuperado','nuevo','subir_pedido','municipio_nuevo','ajuste_muestra','visita_extra'));
alter table public.puntos_eventos add column if not exists visita_extra_id uuid references public.visitas_extra(id) on delete cascade;
create unique index if not exists puntos_eventos_visita_extra_uq on public.puntos_eventos(visita_extra_id) where visita_extra_id is not null;

-- Registra una visita extra si cumple todas las reglas. Devuelve jsonb {ok, codigo, hechas, limite, puntos}.
-- Códigos de rechazo: 'ajeno' (el cliente no es del asesor), 'en_tarea' (está en la tarea de hoy),
-- 'repetida' (ya visitado hoy), 'reciente' (visitado hace menos de p_dias_entre días), 'tope' (ya hizo las p_limite de hoy).
create or replace function public.registrar_visita_extra(
  p_asesor uuid, p_cliente uuid, p_fecha date, p_estado text, p_limite integer, p_puntos integer, p_dias_entre integer
)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_hechas integer;
  v_id uuid;
begin
  if p_limite is null or p_limite < 1 or p_puntos is null or p_puntos < 1 or p_dias_entre is null or p_dias_entre < 0 then
    raise exception 'parámetros no válidos';
  end if;
  -- Un asesor a la vez por día: evita que dos envíos simultáneos pasen el tope.
  perform pg_advisory_xact_lock(hashtext('visita_extra:' || p_asesor::text || ':' || p_fecha::text));

  if not exists (select 1 from public.clientes where id = p_cliente and asesor_id = p_asesor) then
    return jsonb_build_object('ok', false, 'codigo', 'ajeno');
  end if;
  if exists (
    select 1 from public.tarea_items i join public.tareas_dia t on t.id = i.tarea_id
     where t.asesor_id = p_asesor and t.fecha = p_fecha and i.cliente_id = p_cliente
  ) then
    return jsonb_build_object('ok', false, 'codigo', 'en_tarea');
  end if;
  if exists (select 1 from public.visitas_extra where asesor_id = p_asesor and cliente_id = p_cliente and fecha = p_fecha) then
    return jsonb_build_object('ok', false, 'codigo', 'repetida');
  end if;
  if exists (
    select 1 from public.visitas_extra
     where asesor_id = p_asesor and cliente_id = p_cliente and fecha > p_fecha - p_dias_entre and fecha < p_fecha
  ) then
    return jsonb_build_object('ok', false, 'codigo', 'reciente');
  end if;
  select count(*) into v_hechas from public.visitas_extra where asesor_id = p_asesor and fecha = p_fecha;
  if v_hechas >= p_limite then
    return jsonb_build_object('ok', false, 'codigo', 'tope', 'hechas', v_hechas, 'limite', p_limite);
  end if;

  insert into public.visitas_extra (asesor_id, cliente_id, fecha, estado_cliente)
  values (p_asesor, p_cliente, p_fecha, p_estado) returning id into v_id;
  insert into public.puntos_eventos (asesor_id, fecha, accion, puntos, visita_extra_id)
  values (p_asesor, p_fecha, 'visita_extra', p_puntos, v_id);

  return jsonb_build_object('ok', true, 'codigo', 'ok', 'hechas', v_hechas + 1, 'limite', p_limite, 'puntos', p_puntos, 'visita_id', v_id);
end;
$$;

revoke all on function public.registrar_visita_extra(uuid, uuid, date, text, integer, integer, integer) from public, anon, authenticated;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.registrar_visita_extra(uuid, uuid, date, text, integer, integer, integer) to service_role;
  end if;
end $$;
