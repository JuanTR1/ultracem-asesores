-- =============================================================================
-- Ultracem | Asesores · 0002: cambio de meta atómico (corrige D4 del QA de B1–B3)
-- Actualiza la meta del asesor y registra metas_historial en UNA transacción:
-- o se guardan ambos o ninguno. Aplicar en Supabase → SQL Editor (después de 0001).
-- La llama solo el servidor con service_role, después de validar sesión y rol admin.
-- =============================================================================

create or replace function public.guardar_meta_asesor(
  p_codigo text,
  p_participacion numeric,
  p_clientes integer,
  p_usuario uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_part numeric;
  v_cli integer;
  v_cambios integer := 0;
begin
  -- Validación también en la BD (defensa en profundidad; los checks de la tabla la repiten).
  if p_participacion is null or p_participacion < 0.001 or p_participacion > 1 then
    raise exception 'participacion_fuera_de_rango' using errcode = '22023';
  end if;
  if p_clientes is null or p_clientes < 1 or p_clientes > 500 then
    raise exception 'clientes_fuera_de_rango' using errcode = '22023';
  end if;

  select id, participacion_objetivo, clientes_objetivo into v_id, v_part, v_cli
  from public.asesores where codigo = p_codigo
  for update;
  if v_id is null then
    raise exception 'asesor_no_encontrado' using errcode = 'P0002';
  end if;

  if v_part is distinct from p_participacion then
    insert into public.metas_historial (asesor_id, campo, valor_anterior, valor_nuevo, cambiado_por)
    values (v_id, 'participacion_objetivo', v_part, p_participacion, p_usuario);
    v_cambios := v_cambios + 1;
  end if;
  if v_cli is distinct from p_clientes then
    insert into public.metas_historial (asesor_id, campo, valor_anterior, valor_nuevo, cambiado_por)
    values (v_id, 'clientes_objetivo', v_cli, p_clientes, p_usuario);
    v_cambios := v_cambios + 1;
  end if;

  if v_cambios > 0 then
    update public.asesores
    set participacion_objetivo = p_participacion, clientes_objetivo = p_clientes, actualizado_en = now()
    where id = v_id;
  end if;

  return jsonb_build_object('cambios', v_cambios);
end $$;

-- Solo el servidor (service_role) puede ejecutarla.
revoke all on function public.guardar_meta_asesor(text, numeric, integer, uuid) from public, anon, authenticated;
grant execute on function public.guardar_meta_asesor(text, numeric, integer, uuid) to service_role;
