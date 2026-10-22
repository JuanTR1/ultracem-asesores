-- =============================================================================
-- Ultracem | Asesores · 0003: premios del ranking semanal por departamento (D-25)
-- El ranking se calcula al vuelo en el servidor; aquí solo se guardan los premios
-- asignados al top 3 de cada departamento con ranking (semanas cerradas).
-- Aplicar en Supabase → SQL Editor (después de 0001 y 0002). Idempotente.
-- Premios PROPUESTOS, pendientes de aprobación de Ultracem.
-- =============================================================================

create table if not exists public.premios_semanales (
  id               uuid primary key default gen_random_uuid(),
  semana_inicio    date not null check (extract(isodow from semana_inicio) = 1), -- lunes (hora de Bogotá)
  departamento_id  uuid not null references public.departamentos(id) on delete cascade,
  asesor_id        uuid not null references public.asesores(id) on delete cascade,
  puesto           smallint not null check (puesto between 1 and 3),
  premio           text not null check (char_length(premio) between 1 and 200),
  estado           text not null default 'asignado' check (estado in ('asignado', 'entregado')),
  asignado_en      timestamptz not null default now(),
  entregado_en     timestamptz,
  asignado_por     uuid references auth.users(id) on delete set null,
  unique (semana_inicio, departamento_id, puesto),
  unique (semana_inicio, departamento_id, asesor_id),
  check ((estado = 'entregado') = (entregado_en is not null))
);
create index if not exists premios_semanales_asesor_idx on public.premios_semanales(asesor_id, semana_inicio desc);

-- RLS: el asesor lee solo sus premios; el admin, todos. Sin políticas de escritura:
-- solo el servidor (service_role) asigna o entrega, después de validar rol y semana cerrada.
alter table public.premios_semanales enable row level security;
drop policy if exists premios_semanales_select on public.premios_semanales;
create policy premios_semanales_select on public.premios_semanales for select to authenticated
  using (public.es_admin() or asesor_id = public.mi_asesor_id());
