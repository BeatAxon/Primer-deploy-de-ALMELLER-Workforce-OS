-- =============================================================================
-- Ecuador contract metadata and supervisor-facing alerts
-- -----------------------------------------------------------------------------
-- Extends payroll compensation with legal Ecuador contract modalities, contract
-- dates, probation tracking and advance notice settings for direct supervisors.
-- =============================================================================

create table if not exists public.ecuador_contract_types (
  code varchar(60) primary key,
  label varchar(160) not null,
  category varchar(40) not null default 'labor'
    check (category in ('labor','sector','services')),
  default_probation_days integer
    check (default_probation_days is null or default_probation_days between 0 and 90),
  requires_end_date boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.ecuador_contract_types
  (code, label, category, default_probation_days, requires_end_date)
values
  ('indefinite', 'Contrato por tiempo indefinido', 'labor', 90, false),
  ('part_time_permanent', 'Contrato parcial permanente', 'labor', 90, false),
  ('productive', 'Contrato productivo', 'sector', 90, true),
  ('tourism_cultural_creative', 'Contrato turístico, cultural y creativo', 'sector', 90, true),
  ('entrepreneurship', 'Contrato de emprendimiento', 'sector', 90, true),
  ('young_worker', 'Contrato joven', 'sector', 90, true),
  ('special_emergent', 'Contrato especial emergente', 'labor', 90, true),
  ('specific_work', 'Contrato por obra cierta', 'labor', null, true),
  ('specific_service_business_line', 'Contrato por obra o servicio determinado dentro del giro del negocio', 'labor', null, true),
  ('task', 'Contrato por tarea', 'labor', null, true),
  ('piecework', 'Contrato a destajo', 'labor', null, true),
  ('seasonal', 'Contrato de temporada', 'labor', null, true),
  ('eventual', 'Contrato eventual', 'labor', 30, true),
  ('occasional', 'Contrato ocasional', 'labor', 30, true),
  ('apprenticeship', 'Contrato de aprendizaje', 'labor', null, true),
  ('domestic_service', 'Contrato de servicio doméstico', 'labor', 15, false),
  ('artisan_operator', 'Contrato entre artesano y operario', 'labor', null, false),
  ('professional_services_invoice', 'Servicios profesionales con factura', 'services', null, true)
on conflict (code) do update
set label = excluded.label,
    category = excluded.category,
    default_probation_days = excluded.default_probation_days,
    requires_end_date = excluded.requires_end_date,
    active = true;

alter table public.employee_compensation
  add column if not exists ecuador_contract_type varchar(60) not null default 'indefinite',
  add column if not exists contract_starts_on date,
  add column if not exists contract_ends_on date,
  add column if not exists probation_enabled boolean not null default false,
  add column if not exists probation_ends_on date,
  add column if not exists supervisor_alert_days_before integer not null default 30,
  add column if not exists probation_alert_days_before integer not null default 7;

do $$
begin
  alter table public.employee_compensation
    drop constraint if exists employee_compensation_ecuador_contract_type_fkey;
  alter table public.employee_compensation
    add constraint employee_compensation_ecuador_contract_type_fkey
    foreign key (ecuador_contract_type)
    references public.ecuador_contract_types(code);

  alter table public.employee_compensation
    drop constraint if exists employee_compensation_contract_dates_check;
  alter table public.employee_compensation
    add constraint employee_compensation_contract_dates_check
    check (contract_ends_on is null or contract_starts_on is null or contract_ends_on >= contract_starts_on);

  alter table public.employee_compensation
    drop constraint if exists employee_compensation_probation_dates_check;
  alter table public.employee_compensation
    add constraint employee_compensation_probation_dates_check
    check (probation_ends_on is null or contract_starts_on is null or probation_ends_on >= contract_starts_on);

  alter table public.employee_compensation
    drop constraint if exists employee_compensation_supervisor_alert_days_check;
  alter table public.employee_compensation
    add constraint employee_compensation_supervisor_alert_days_check
    check (supervisor_alert_days_before between 1 and 120);

  alter table public.employee_compensation
    drop constraint if exists employee_compensation_probation_alert_days_check;
  alter table public.employee_compensation
    add constraint employee_compensation_probation_alert_days_check
    check (probation_alert_days_before between 1 and 60);
end $$;

alter table public.ecuador_contract_types enable row level security;

drop policy if exists "ecuador_contract_types: authenticated read active" on public.ecuador_contract_types;
create policy "ecuador_contract_types: authenticated read active"
  on public.ecuador_contract_types for select
  using (active is true and auth.uid() is not null);
