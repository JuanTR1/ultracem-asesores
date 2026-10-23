-- =============================================================================
-- Ultracem | Asesores · 0006: canje directo, sin aprobación del supervisor (B20, D-48)
-- - Un canje válido queda CONFIRMADO al instante (estado 'aprobado') y descuenta saldo.
-- - El supervisor ya no aprueba ni rechaza: solo marca «entregado» con fecha.
-- - Los canjes que quedaron «en revisión» pasan a confirmados.
-- - Se conservan los estados 'en_revision' y 'rechazado' en la restricción para no perder historial.
-- Aplicar en Supabase → SQL Editor después de 0001–0005. Idempotente.
-- =============================================================================

alter table public.canjes alter column estado set default 'aprobado';

update public.canjes
   set estado = 'aprobado', revisado_en = coalesce(revisado_en, creado_en)
 where estado = 'en_revision';

-- Canje atómico (D-35) con confirmación inmediata. Mismas reglas y bloqueos que en 0004:
-- activo → nivel → límite del asesor → cupo del equipo → saldo.
create or replace function public.canjear_premio(p_asesor uuid, p_premio uuid, p_ahora timestamptz default now())
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_premio   public.premios_catalogo%rowtype;
  v_acum     integer;
  v_gastado  integer;
  v_saldo    integer;
  v_nivel    smallint;
  v_usados   integer;
  v_equipo   integer;
  v_id       uuid;
begin
  perform pg_advisory_xact_lock(hashtext('canje-asesor:' || p_asesor::text));
  perform pg_advisory_xact_lock(hashtext('canje-premio:' || p_premio::text));

  if not exists (select 1 from public.asesores where id = p_asesor) then
    return jsonb_build_object('ok', false, 'codigo', 'asesor', 'mensaje', 'Asesor no válido.');
  end if;
  select * into v_premio from public.premios_catalogo where id = p_premio;
  if not found or v_premio.estado = 'eliminado' then
    return jsonb_build_object('ok', false, 'codigo', 'no_existe', 'mensaje', 'Este premio ya no está en el catálogo.');
  end if;
  if v_premio.estado <> 'activo' then
    return jsonb_build_object('ok', false, 'codigo', 'pausado', 'mensaje', 'Este premio está pausado por ahora.');
  end if;

  select coalesce(sum(puntos), 0)::integer into v_acum from public.puntos_eventos where asesor_id = p_asesor;
  select coalesce(max(orden), 1) into v_nivel from public.niveles where puntos_min <= v_acum;
  if v_nivel < v_premio.nivel_min then
    return jsonb_build_object('ok', false, 'codigo', 'nivel', 'mensaje', 'Este premio se desbloquea en un nivel más alto.');
  end if;

  select coalesce(sum(puntos), 0)::integer into v_gastado from public.canjes where asesor_id = p_asesor and estado <> 'rechazado';
  v_saldo := v_acum - v_gastado;

  select count(*)::integer into v_usados from public.canjes
   where asesor_id = p_asesor and premio_id = p_premio and estado <> 'rechazado'
     and creado_en >= public.inicio_periodo_canje(v_premio.limite_periodo, p_ahora);
  if v_usados >= v_premio.limite_cantidad then
    return jsonb_build_object('ok', false, 'codigo', 'limite', 'mensaje', 'Ya alcanzaste el límite de este premio para el periodo.', 'saldo', v_saldo);
  end if;

  if v_premio.cupo_equipo_mes is not null then
    select count(*)::integer into v_equipo from public.canjes
     where premio_id = p_premio and estado <> 'rechazado' and creado_en >= public.inicio_periodo_canje('mes', p_ahora);
    if v_equipo >= v_premio.cupo_equipo_mes then
      return jsonb_build_object('ok', false, 'codigo', 'agotado', 'mensaje', 'Este premio se agotó este mes. Vuelve el próximo.', 'saldo', v_saldo);
    end if;
  end if;

  if v_saldo < v_premio.puntos then
    return jsonb_build_object('ok', false, 'codigo', 'saldo', 'mensaje', 'Aún no te alcanzan los puntos para este premio.', 'saldo', v_saldo);
  end if;

  insert into public.canjes (asesor_id, premio_id, premio_nombre, puntos, estado, creado_en, revisado_en)
  values (p_asesor, p_premio, v_premio.nombre, v_premio.puntos, 'aprobado', p_ahora, p_ahora)
  returning id into v_id;
  return jsonb_build_object('ok', true, 'codigo', 'ok', 'mensaje', '¡Canje confirmado! El supervisor te avisará cuando lo entregue.', 'canje_id', v_id, 'saldo', v_saldo - v_premio.puntos);
end;
$$;

revoke all on function public.canjear_premio(uuid, uuid, timestamptz) from public, anon, authenticated;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.canjear_premio(uuid, uuid, timestamptz) to service_role;
  end if;
end $$;
