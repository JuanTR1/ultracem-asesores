-- =============================================================================
-- Ultracem | Asesores · Esquema inicial (B1)
-- Modelo de REQUISITOS §3 con los ajustes de DECISIONES D-15 (login con roles) y D-18.
-- Aplicar en Supabase → SQL Editor (o con `supabase db push`). Es idempotente en lo
-- posible (if not exists / or replace), pero está pensado para una base vacía.
-- =============================================================================

-- gen_random_uuid() es nativo desde PostgreSQL 13: no hace falta pgcrypto.

-- -----------------------------------------------------------------------------
-- Catálogos y parámetros
-- -----------------------------------------------------------------------------
create table if not exists public.parametros (
  clave        text primary key,
  valor        text not null,
  descripcion  text,
  es_muestra   boolean not null default true
);

create table if not exists public.niveles (
  orden             smallint primary key check (orden between 1 and 5),
  nombre            text not null,
  puntos_min        integer not null unique check (puntos_min >= 0),
  premio_simbolico  text not null
);

-- -----------------------------------------------------------------------------
-- Territorio
-- El mercado de un departamento es la suma de sus municipios (no se guarda dos veces).
-- -----------------------------------------------------------------------------
create table if not exists public.departamentos (
  id                           uuid primary key default gen_random_uuid(),
  codigo                       text not null unique,
  nombre                       text not null unique,
  capital                      text,
  participacion_objetivo       numeric(7,4) not null check (participacion_objetivo > 0 and participacion_objetivo <= 1),
  participacion_por_confirmar  boolean not null default false,
  zona_comercial               boolean not null default true, -- true: zonas del equipo (§03); false: resto del país
  es_muestra                   boolean not null default true
);

create table if not exists public.municipios (
  id                      uuid primary key default gen_random_uuid(),
  departamento_id         uuid not null references public.departamentos(id) on delete cascade,
  codigo                  text not null unique,
  nombre                  text not null,
  es_capital              boolean not null default false,
  mercado_t               numeric(14,3) not null check (mercado_t >= 0),
  potencial_constructivo  text not null check (potencial_constructivo in ('alto','medio','bajo')),
  es_muestra              boolean not null default true,
  unique (departamento_id, nombre)
);
create index if not exists municipios_departamento_idx on public.municipios(departamento_id);

-- -----------------------------------------------------------------------------
-- Asesores y metas
-- -----------------------------------------------------------------------------
create table if not exists public.asesores (
  id                      uuid primary key default gen_random_uuid(),
  codigo                  text not null unique,
  nombre                  text not null,
  departamento_id         uuid not null references public.departamentos(id), -- zona principal
  participacion_objetivo  numeric(7,4) not null check (participacion_objetivo >= 0.001 and participacion_objetivo <= 1),
  clientes_objetivo       integer not null default 50 check (clientes_objetivo between 1 and 500),
  recuperados_objetivo    integer not null default 20 check (recuperados_objetivo >= 0),
  nuevos_objetivo         integer not null default 10 check (nuevos_objetivo >= 0),
  cobertura_objetivo      numeric(5,4) not null default 0.80 check (cobertura_objetivo > 0 and cobertura_objetivo <= 1),
  actualizado_en          timestamptz not null default now(),
  es_muestra              boolean not null default true
);

-- Territorio del asesor: un municipio puede repartirse entre varios asesores
-- (p. ej. la capital por sectores). mercado_asesor = Σ mercado_t × fraccion_mercado.
create table if not exists public.asesor_municipios (
  asesor_id         uuid not null references public.asesores(id) on delete cascade,
  municipio_id      uuid not null references public.municipios(id) on delete cascade,
  fraccion_mercado  numeric(6,4) not null default 1 check (fraccion_mercado > 0 and fraccion_mercado <= 1),
  es_muestra        boolean not null default true,
  primary key (asesor_id, municipio_id)
);
create index if not exists asesor_municipios_municipio_idx on public.asesor_municipios(municipio_id);

-- La suma de fracciones de un municipio no puede pasar de 1.
create or replace function public.validar_fraccion_municipio()
returns trigger language plpgsql as $$
begin
  if (select coalesce(sum(fraccion_mercado), 0) from public.asesor_municipios where municipio_id = new.municipio_id) > 1.0001 then
    raise exception 'La suma de fracciones del municipio % supera 1', new.municipio_id;
  end if;
  return new;
end $$;
drop trigger if exists asesor_municipios_fraccion on public.asesor_municipios;
create constraint trigger asesor_municipios_fraccion
  after insert or update on public.asesor_municipios
  deferrable initially deferred
  for each row execute function public.validar_fraccion_municipio();

create table if not exists public.metas_historial (
  id              bigint generated always as identity primary key,
  asesor_id       uuid not null references public.asesores(id) on delete cascade,
  campo           text not null check (campo in ('participacion_objetivo','clientes_objetivo')),
  valor_anterior  numeric,
  valor_nuevo     numeric not null,
  cambiado_por    uuid references auth.users(id) on delete set null,
  cambiado_en     timestamptz not null default now()
);
create index if not exists metas_historial_asesor_idx on public.metas_historial(asesor_id, cambiado_en desc);

-- -----------------------------------------------------------------------------
-- Clientes y ventas (mensuales, ene–jul 2026)
-- -----------------------------------------------------------------------------
create table if not exists public.clientes (
  id                    uuid primary key default gen_random_uuid(),
  codigo                text not null unique,
  asesor_id             uuid references public.asesores(id) on delete set null, -- null: cuenta nacional fuera del equipo
  municipio_id          uuid not null references public.municipios(id),
  nombre                text not null,
  tipo                  text not null check (tipo in ('atendido','potencial')),
  fecha_primera_compra  date,          -- define «nuevo» (§4.4); null en potenciales
  tamano_estimado_t     numeric(12,3) check (tamano_estimado_t >= 0), -- puede faltar: la IA no lo inventa
  telefono              text,          -- puede faltar
  direccion             text,          -- puede faltar
  es_muestra            boolean not null default true,
  check (tipo = 'atendido' or fecha_primera_compra is null)
);
create index if not exists clientes_asesor_idx on public.clientes(asesor_id);
create index if not exists clientes_municipio_idx on public.clientes(municipio_id);

create table if not exists public.ventas (
  id           uuid primary key default gen_random_uuid(),
  cliente_id   uuid not null references public.clientes(id) on delete cascade,
  periodo      date not null check (extract(day from periodo) = 1), -- primer día del mes
  toneladas    numeric(12,3) not null check (toneladas >= 0),
  num_pedidos  integer not null default 1 check (num_pedidos >= 0),
  es_muestra   boolean not null default true,
  unique (cliente_id, periodo)
);
create index if not exists ventas_periodo_idx on public.ventas(periodo);

-- -----------------------------------------------------------------------------
-- Usuarios (D-15): perfil enlazado a auth.users con rol
-- -----------------------------------------------------------------------------
create table if not exists public.perfiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  nombre     text not null,
  email      text,
  rol        text not null check (rol in ('admin','asesor')),
  asesor_id  uuid unique references public.asesores(id) on delete restrict,
  creado_en  timestamptz not null default now(),
  check ((rol = 'admin' and asesor_id is null) or (rol = 'asesor' and asesor_id is not null))
);

-- -----------------------------------------------------------------------------
-- Tarea del día, ítems y puntos
-- -----------------------------------------------------------------------------
create table if not exists public.tareas_dia (
  id                    uuid primary key default gen_random_uuid(),
  asesor_id             uuid not null references public.asesores(id) on delete cascade,
  fecha                 date not null,
  origen                text not null check (origen in ('ia','reglas')),
  modelo                text,
  mensaje_animo         text,
  mensaje_recordatorio  text,
  creada_en             timestamptz not null default now(),
  unique (asesor_id, fecha)
);

create table if not exists public.tarea_items (
  id           uuid primary key default gen_random_uuid(),
  tarea_id     uuid not null references public.tareas_dia(id) on delete cascade,
  cliente_id   uuid not null references public.clientes(id) on delete cascade,
  orden        smallint not null check (orden between 1 and 5),
  tipo_accion  text not null check (tipo_accion in ('recuperar','nuevo','municipio_sin_compra','subir_pedido')),
  razon        text not null check (char_length(razon) between 1 and 300),
  estado       text not null default 'pendiente' check (estado in ('pendiente','hecha')),
  resultado    text check (resultado in ('recuperado','nuevo','subir_pedido','municipio_nuevo')),
  hecha_en     timestamptz,
  unique (tarea_id, orden),
  unique (tarea_id, cliente_id)
);
create index if not exists tarea_items_cliente_idx on public.tarea_items(cliente_id);

create table if not exists public.puntos_eventos (
  id             uuid primary key default gen_random_uuid(),
  asesor_id      uuid not null references public.asesores(id) on delete cascade,
  fecha          date not null,
  accion         text not null check (accion in ('sugerencia_hecha','recuperado','nuevo','subir_pedido','municipio_nuevo')),
  puntos         integer not null check (puntos > 0),
  tarea_item_id  uuid references public.tarea_items(id) on delete cascade,
  creado_en      timestamptz not null default now(),
  es_muestra     boolean not null default false,
  unique (tarea_item_id, accion) -- idempotencia: marcar dos veces no suma dos veces
);
create index if not exists puntos_eventos_asesor_idx on public.puntos_eventos(asesor_id, fecha);

-- -----------------------------------------------------------------------------
-- Funciones de apoyo para RLS (security definer: leen perfiles sin recursión)
-- -----------------------------------------------------------------------------
create or replace function public.es_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.perfiles where id = auth.uid() and rol = 'admin');
$$;

create or replace function public.mi_asesor_id()
returns uuid language sql stable security definer set search_path = public as $$
  select asesor_id from public.perfiles where id = auth.uid();
$$;

-- KPI nacional agregado: el asesor necesita 7,83 % y la oportunidad para su mensaje de aporte
-- (RF-V1) sin poder leer las ventas de otros asesores.
create or replace function public.resumen_nacional()
returns table (mercado_t numeric, ventas_t numeric, participacion_objetivo numeric, asesores integer)
language sql stable security definer set search_path = public as $$
  with p as (
    select
      (select valor::date from public.parametros where clave = 'periodo_inicio') as ini,
      (select valor::date from public.parametros where clave = 'periodo_fin') as fin,
      (select valor::numeric from public.parametros where clave = 'participacion_objetivo_nacional') as obj
  )
  select
    (select coalesce(sum(m.mercado_t), 0) from public.municipios m),
    (select coalesce(sum(v.toneladas), 0) from public.ventas v, p where v.periodo between p.ini and p.fin),
    (select obj from p),
    (select count(*)::integer from public.asesores);
$$;

revoke all on function public.es_admin() from public, anon;
revoke all on function public.mi_asesor_id() from public, anon;
revoke all on function public.resumen_nacional() from public, anon;
grant execute on function public.es_admin() to authenticated;
grant execute on function public.mi_asesor_id() to authenticated;
grant execute on function public.resumen_nacional() to authenticated;

-- -----------------------------------------------------------------------------
-- RLS: activado en todas las tablas.
-- Lectura: usuarios con sesión. El asesor solo ve lo suyo; el admin ve todo.
-- Escritura: no hay políticas de insert/update/delete → solo el servidor con service_role
-- (que se salta RLS) escribe, después de validar sesión, rol y datos (RNF-4).
-- El rol anon no tiene ninguna política: sin sesión no se lee nada.
-- -----------------------------------------------------------------------------
alter table public.parametros         enable row level security;
alter table public.niveles            enable row level security;
alter table public.departamentos      enable row level security;
alter table public.municipios         enable row level security;
alter table public.asesores           enable row level security;
alter table public.asesor_municipios  enable row level security;
alter table public.metas_historial    enable row level security;
alter table public.clientes           enable row level security;
alter table public.ventas             enable row level security;
alter table public.perfiles           enable row level security;
alter table public.tareas_dia         enable row level security;
alter table public.tarea_items        enable row level security;
alter table public.puntos_eventos     enable row level security;

-- Catálogos y mercado (no son datos personales): cualquier usuario con sesión.
drop policy if exists parametros_select on public.parametros;
create policy parametros_select on public.parametros for select to authenticated using (true);
drop policy if exists niveles_select on public.niveles;
create policy niveles_select on public.niveles for select to authenticated using (true);
drop policy if exists departamentos_select on public.departamentos;
create policy departamentos_select on public.departamentos for select to authenticated using (true);
drop policy if exists municipios_select on public.municipios;
create policy municipios_select on public.municipios for select to authenticated using (true);

-- Datos del asesor: solo los suyos; el admin, todos.
drop policy if exists asesores_select on public.asesores;
create policy asesores_select on public.asesores for select to authenticated
  using (public.es_admin() or id = public.mi_asesor_id());

drop policy if exists asesor_municipios_select on public.asesor_municipios;
create policy asesor_municipios_select on public.asesor_municipios for select to authenticated
  using (public.es_admin() or asesor_id = public.mi_asesor_id());

drop policy if exists metas_historial_select on public.metas_historial;
create policy metas_historial_select on public.metas_historial for select to authenticated
  using (public.es_admin() or asesor_id = public.mi_asesor_id());

drop policy if exists clientes_select on public.clientes;
create policy clientes_select on public.clientes for select to authenticated
  using (public.es_admin() or asesor_id = public.mi_asesor_id());

drop policy if exists ventas_select on public.ventas;
create policy ventas_select on public.ventas for select to authenticated
  using (
    public.es_admin()
    or exists (select 1 from public.clientes c where c.id = ventas.cliente_id and c.asesor_id = public.mi_asesor_id())
  );

drop policy if exists perfiles_select on public.perfiles;
create policy perfiles_select on public.perfiles for select to authenticated
  using (id = auth.uid() or public.es_admin());

drop policy if exists tareas_dia_select on public.tareas_dia;
create policy tareas_dia_select on public.tareas_dia for select to authenticated
  using (public.es_admin() or asesor_id = public.mi_asesor_id());

drop policy if exists tarea_items_select on public.tarea_items;
create policy tarea_items_select on public.tarea_items for select to authenticated
  using (
    public.es_admin()
    or exists (select 1 from public.tareas_dia t where t.id = tarea_items.tarea_id and t.asesor_id = public.mi_asesor_id())
  );

drop policy if exists puntos_eventos_select on public.puntos_eventos;
create policy puntos_eventos_select on public.puntos_eventos for select to authenticated
  using (public.es_admin() or asesor_id = public.mi_asesor_id());
