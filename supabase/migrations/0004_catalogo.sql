-- =============================================================================
-- Ultracem | Asesores · 0004: catálogo de puntos y canjes (B14, D-32 a D-36)
-- - Niveles recalibrados por puntos ACUMULADOS (nunca bajan): 0 · 1.000 · 3.000 · 6.000 · 10.000.
-- - Saldo canjeable = puntos acumulados − puntos de canjes no rechazados (canjear no baja el nivel).
-- - premios_catalogo (editable por el supervisor) y canjes (en revisión → aprobado → entregado / rechazado).
-- - canjear_premio(): valida y registra el canje en una sola transacción, con bloqueo por asesor
--   y por premio (sin doble canje concurrente). Solo la llama el servidor (service_role).
-- - Bucket de Storage «premios» (imágenes públicas, jpg/png/webp ≤ 2 MB; solo el servidor sube).
-- - Semilla del catálogo inicial (PROPUESTO, pendiente de aprobación de Ultracem).
-- Aplicar en Supabase → SQL Editor después de 0001–0003. Idempotente.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Niveles recalibrados (aprobado por el usuario)
-- -----------------------------------------------------------------------------
insert into public.niveles (orden, nombre, puntos_min, premio_simbolico) values
  (1, 'Asesor en formación', 0, 'Insignia de bienvenida'),
  (2, 'Asesor junior', 1000, 'Insignia «Primeros pasos»'),
  (3, 'Asesor consolidado', 3000, 'Insignia «Ritmo constante»'),
  (4, 'Asesor senior', 6000, 'Insignia «Referente»'),
  (5, 'Asesor élite', 10000, 'Insignia «Élite» y mención en el panel del administrador')
on conflict (orden) do update set nombre = excluded.nombre, puntos_min = excluded.puntos_min, premio_simbolico = excluded.premio_simbolico;

-- Ajuste de puntos de muestra para la demo (scripts/puntos-muestra.mjs, D-36).
alter table public.puntos_eventos drop constraint if exists puntos_eventos_accion_check;
alter table public.puntos_eventos add constraint puntos_eventos_accion_check
  check (accion in ('sugerencia_hecha','recuperado','nuevo','subir_pedido','municipio_nuevo','ajuste_muestra'));

-- -----------------------------------------------------------------------------
-- Catálogo
-- -----------------------------------------------------------------------------
create table if not exists public.premios_catalogo (
  id                    uuid primary key default gen_random_uuid(),
  clave                 text unique,                       -- identificador estable de la semilla
  nombre                text not null check (char_length(nombre) between 2 and 120),
  descripcion           text not null default '' check (char_length(descripcion) <= 400),
  tipo                  text not null check (tipo in ('merch','experiencia','descuento','donacion')),
  puntos                integer not null check (puntos between 1 and 100000),
  nivel_min             smallint not null references public.niveles(orden),
  limite_cantidad       smallint not null check (limite_cantidad between 1 and 99),
  limite_periodo        text not null check (limite_periodo in ('mes','trimestre','semestre','anio','total')),
  cupo_equipo_mes       integer check (cupo_equipo_mes is null or cupo_equipo_mes between 1 and 10000),
  ilustracion           text check (ilustracion is null or ilustracion ~ '^[a-z0-9-]{2,40}$'),
  imagen_path           text check (imagen_path is null or char_length(imagen_path) <= 300),
  aliado_por_confirmar  boolean not null default false,
  estado                text not null default 'activo' check (estado in ('activo','pausado','eliminado')),
  orden                 smallint not null default 100,
  es_muestra            boolean not null default false,
  creado_en             timestamptz not null default now(),
  actualizado_en        timestamptz not null default now()
);

create table if not exists public.canjes (
  id             uuid primary key default gen_random_uuid(),
  asesor_id      uuid not null references public.asesores(id) on delete cascade,
  premio_id      uuid not null references public.premios_catalogo(id) on delete restrict,
  premio_nombre  text not null,                 -- copia: el historial no cambia si se edita el premio
  puntos         integer not null check (puntos > 0),
  estado         text not null default 'en_revision' check (estado in ('en_revision','aprobado','entregado','rechazado')),
  motivo         text check (motivo is null or char_length(motivo) between 3 and 300),
  creado_en      timestamptz not null default now(),
  revisado_en    timestamptz,
  entregado_en   timestamptz,
  revisado_por   uuid references auth.users(id) on delete set null,
  es_muestra     boolean not null default false,
  check ((estado = 'rechazado') = (motivo is not null)),
  check ((estado = 'entregado') = (entregado_en is not null))
);
create index if not exists canjes_asesor_idx on public.canjes(asesor_id, creado_en desc);
create index if not exists canjes_premio_idx on public.canjes(premio_id, creado_en);
create index if not exists canjes_estado_idx on public.canjes(estado, creado_en desc);

-- RLS: el asesor lee el catálogo activo y SUS canjes; el admin, todo. Sin políticas de escritura:
-- solo el servidor (service_role) escribe, después de validar sesión, rol y reglas.
alter table public.premios_catalogo enable row level security;
alter table public.canjes enable row level security;
drop policy if exists premios_catalogo_select on public.premios_catalogo;
create policy premios_catalogo_select on public.premios_catalogo for select to authenticated
  using (public.es_admin() or estado = 'activo');
drop policy if exists canjes_select on public.canjes;
create policy canjes_select on public.canjes for select to authenticated
  using (public.es_admin() or asesor_id = public.mi_asesor_id());

-- -----------------------------------------------------------------------------
-- Inicio del periodo de un límite, en hora de Bogotá (UTC−5 todo el año, como el ranking).
-- -----------------------------------------------------------------------------
create or replace function public.inicio_periodo_canje(p_periodo text, p_ahora timestamptz)
returns timestamptz language sql immutable set search_path = public as $$
  with b as (select (p_ahora at time zone 'UTC') - interval '5 hours' as t)
  select case p_periodo
    when 'mes'       then date_trunc('month', b.t)
    when 'trimestre' then date_trunc('quarter', b.t)
    when 'semestre'  then make_timestamp(extract(year from b.t)::int, case when extract(month from b.t) <= 6 then 1 else 7 end, 1, 0, 0, 0)
    when 'anio'      then date_trunc('year', b.t)
    else '-infinity'::timestamp
  end at time zone 'UTC' + interval '5 hours'
  from b;
$$;

-- Uso del cupo de equipo en el mes en curso (agregado, sin datos de otros asesores).
create or replace function public.uso_equipo_mes()
returns table (premio_id uuid, usados integer)
language sql stable security definer set search_path = public as $$
  select c.premio_id, count(*)::integer
  from public.canjes c
  where c.estado <> 'rechazado' and c.creado_en >= public.inicio_periodo_canje('mes', now())
  group by c.premio_id;
$$;

-- -----------------------------------------------------------------------------
-- Canje atómico. Devuelve {ok, codigo, mensaje, canje_id, saldo}. Orden de las reglas (igual que
-- evaluarCanje en src/lib/calculos/catalogo.ts): activo → nivel → límite del asesor → cupo → saldo.
-- Bloqueos de transacción: primero el del asesor (sin doble canje concurrente del mismo asesor),
-- luego el del premio (cupo de equipo). El orden fijo evita interbloqueos.
-- -----------------------------------------------------------------------------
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

  insert into public.canjes (asesor_id, premio_id, premio_nombre, puntos, creado_en)
  values (p_asesor, p_premio, v_premio.nombre, v_premio.puntos, p_ahora)
  returning id into v_id;
  return jsonb_build_object('ok', true, 'codigo', 'ok', 'mensaje', 'Canje enviado. Queda en revisión.', 'canje_id', v_id, 'saldo', v_saldo - v_premio.puntos);
end;
$$;

revoke all on function public.canjear_premio(uuid, uuid, timestamptz) from public, anon, authenticated;
revoke all on function public.uso_equipo_mes() from public, anon;
revoke all on function public.inicio_periodo_canje(text, timestamptz) from public, anon;
grant execute on function public.uso_equipo_mes() to authenticated;
grant execute on function public.inicio_periodo_canje(text, timestamptz) to authenticated;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.canjear_premio(uuid, uuid, timestamptz) to service_role;
    grant execute on function public.uso_equipo_mes() to service_role;
  end if;
end $$;

-- -----------------------------------------------------------------------------
-- Storage: bucket público «premios» (fotos de premios; no son datos personales).
-- Sin políticas de escritura en storage.objects: solo el servidor sube con service_role,
-- después de validar rol admin, tipo (jpg/png/webp) y tamaño (≤ 2 MB).
-- -----------------------------------------------------------------------------
do $$ begin
  if exists (select 1 from information_schema.tables where table_schema = 'storage' and table_name = 'buckets') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('premios', 'premios', true, 2097152, array['image/jpeg','image/png','image/webp'])
    on conflict (id) do update set public = true, file_size_limit = 2097152, allowed_mime_types = array['image/jpeg','image/png','image/webp'];
  end if;
end $$;

-- -----------------------------------------------------------------------------
-- Catálogo inicial (PROPUESTO, pendiente de aprobación de Ultracem). «on conflict do nothing»:
-- volver a correr la migración no pisa lo que el supervisor haya editado.
-- -----------------------------------------------------------------------------
insert into public.premios_catalogo
  (clave, nombre, descripcion, tipo, puntos, nivel_min, limite_cantidad, limite_periodo, cupo_equipo_mes, ilustracion, aliado_por_confirmar, orden, es_muestra)
values
  ('llavero',         'Llavero o destapador Ultracem', 'Llavero metálico con destapador y el logo de Ultracem.', 'merch', 150, 1, 2, 'mes', null, 'llavero', false, 10, true),
  ('stickers-cemi',   'Stickers y pines de Cemi', 'Un set de stickers y un pin de Cemi para el casco, el carro o la libreta.', 'merch', 150, 1, 2, 'mes', null, 'stickers-cemi', false, 11, true),
  ('libreta',         'Libreta y bolígrafo Ultracem', 'Libreta de pasta dura y bolígrafo para tus visitas.', 'merch', 250, 1, 1, 'mes', null, 'libreta', false, 12, true),
  ('soporte-celular', 'Soporte de celular para carro o moto', 'Soporte firme para llevar la ruta a la vista.', 'merch', 500, 1, 1, 'total', null, 'soporte-celular', false, 13, true),
  ('accesorio-cemi',  'Accesorio de Cemi en la app', 'Gafas, bufanda o trofeo para tu Cemi: se ve en tu Cemi dentro de la app.', 'experiencia', 300, 2, 2, 'mes', null, 'accesorio-cemi', false, 20, true),
  ('gorra',           'Gorra Ultracem', 'Gorra con el logo bordado.', 'merch', 400, 2, 1, 'mes', null, 'gorra', false, 21, true),
  ('mug',             'Mug o termo Ultracem', 'Para el tinto de la mañana antes de la ruta.', 'merch', 500, 2, 1, 'mes', null, 'mug', false, 22, true),
  ('sombrilla',       'Sombrilla grande Ultracem', 'Sombrilla grande para el sol y el aguacero.', 'merch', 600, 2, 1, 'trimestre', null, 'sombrilla', false, 23, true),
  ('camiseta',        'Camiseta Ultracem', 'Camiseta tipo polo con el logo.', 'merch', 600, 3, 1, 'mes', null, 'camiseta', false, 30, true),
  ('chaleco',         'Chaleco reflectivo Ultracem', 'Chaleco reflectivo para moverte seguro en obra y en vía.', 'merch', 700, 3, 1, 'trimestre', null, 'chaleco', false, 31, true),
  ('kit-pop',         'Kit de muestras y material POP para clientes', 'Muestras y material de punto de venta para dejar en tus ferreterías.', 'merch', 700, 3, 2, 'mes', 20, 'kit-pop', false, 32, true),
  ('power-bank',      'Power bank', 'Batería portátil para que el celular aguante toda la ruta.', 'merch', 800, 3, 1, 'trimestre', null, 'power-bank', false, 33, true),
  ('tula',            'Tula Ultracem', 'Tula resistente para muestras y catálogos.', 'merch', 900, 3, 1, 'trimestre', null, 'tula', false, 34, true),
  ('donacion',        'Donación a una fundación que elijas', 'Ultracem dona en tu nombre a una fundación que escojas.', 'donacion', 800, 4, 1, 'mes', null, 'donacion', false, 40, true),
  ('cemento-obra',    'Cemento para una obra comunitaria de tu barrio', 'Bultos de cemento para una obra de tu comunidad.', 'donacion', 1000, 4, 1, 'mes', 4, 'cemento-obra', false, 41, true),
  ('peluche-cemi',    'Peluche de Cemi (edición limitada)', 'Cemi de peluche, con su casco amarillo.', 'merch', 1000, 4, 1, 'total', 10, 'peluche-cemi', false, 42, true),
  ('morral',          'Morral o maletín para laptop Ultracem', 'Morral acolchado para portátil.', 'merch', 1200, 4, 1, 'semestre', null, 'morral', false, 43, true),
  ('chaqueta',        'Chaqueta rompevientos Ultracem', 'Chaqueta liviana contra viento y lluvia.', 'merch', 1400, 4, 1, 'semestre', null, 'chaqueta', false, 44, true),
  ('visita-planta',   'Visita guiada a la planta Ultracem', 'Conoce cómo se hace el cemento que vendes.', 'experiencia', 1800, 5, 1, 'anio', 6, 'visita-planta', false, 50, true),
  ('bono-lavado',     '20 % en lavado de carro o moto', 'Bono de descuento en un lavadero aliado. No es dinero.', 'descuento', 300, 2, 1, 'mes', null, 'bono-lavado', true, 60, true),
  ('bono-cine',       '2x1 en boletas de cine', 'Bono 2x1 en un cine aliado. No es dinero.', 'descuento', 400, 2, 1, 'mes', 8, 'bono-cine', true, 61, true),
  ('bono-restaurante','20 % en restaurante aliado', 'Bono de descuento en un restaurante aliado. No es dinero.', 'descuento', 600, 3, 1, 'mes', 8, 'bono-restaurante', true, 62, true),
  ('bono-mercado',    '10 % en mercado (Olímpica, Jumbo o Éxito)', 'Bono de descuento en una cadena de supermercados aliada. No es dinero.', 'descuento', 700, 3, 1, 'mes', null, 'bono-mercado', true, 63, true),
  ('bono-ropa',       '20 % en tienda de ropa o deportes', 'Bono de descuento en una tienda aliada. No es dinero.', 'descuento', 800, 4, 1, 'mes', null, 'bono-ropa', true, 64, true),
  ('bono-futbol',     '15 % en boletas del Junior', 'Bono de descuento en boletería. No es dinero.', 'descuento', 1000, 4, 1, 'trimestre', 4, 'bono-futbol', true, 65, true),
  ('bono-tecnologia', '20 % en tecnología o electrodomésticos', 'Bono de descuento en una tienda aliada. No es dinero.', 'descuento', 1800, 5, 1, 'trimestre', null, 'bono-tecnologia', true, 66, true)
on conflict (clave) do nothing;
