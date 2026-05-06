-- =============================================================================
-- Payroll MVP: compensation, periods, calculated entries and overtime rules
-- -----------------------------------------------------------------------------
-- Multitenant, RLS-first payroll foundation connected to organization_users and
-- attendance_logs. Compensation is sensitive: only payroll admins manage it;
-- managers can read direct reports and employees can read their own detail.
-- =============================================================================

create table if not exists public.employee_compensation (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  base_salary_monthly numeric(12,2) not null default 0
    check (base_salary_monthly >= 0),
  contract_type varchar(30) not null default 'full_time'
    check (contract_type in ('full_time','part_time','contractor','intern')),
  weekly_hours numeric(5,2) not null default 40
    check (weekly_hours > 0 and weekly_hours <= 80),
  currency char(3) not null default 'USD',
  fixed_bonus numeric(12,2) not null default 0
    check (fixed_bonus >= 0),
  fixed_discount numeric(12,2) not null default 0
    check (fixed_discount >= 0),
  effective_from date not null default current_date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (organization_id, profile_id),
  foreign key (organization_id, profile_id)
    references public.organization_users(organization_id, profile_id) on delete cascade
);

create index if not exists idx_employee_compensation_profile
  on public.employee_compensation(profile_id);

drop trigger if exists trg_employee_compensation_updated on public.employee_compensation;
create trigger trg_employee_compensation_updated
before update on public.employee_compensation
for each row execute function public.set_updated_at();

create table if not exists public.overtime_rules (
  organization_id uuid primary key references public.organizations(id) on delete cascade,
  standard_weekly_hours numeric(5,2) not null default 40
    check (standard_weekly_hours > 0 and standard_weekly_hours <= 80),
  supplementary_multiplier numeric(5,2) not null default 1.5
    check (supplementary_multiplier >= 1),
  extraordinary_multiplier numeric(5,2) not null default 2.0
    check (extraordinary_multiplier >= 1),
  supplementary_monthly_cap_hours numeric(6,2) not null default 8
    check (supplementary_monthly_cap_hours >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_overtime_rules_updated on public.overtime_rules;
create trigger trg_overtime_rules_updated
before update on public.overtime_rules
for each row execute function public.set_updated_at();

insert into public.overtime_rules (organization_id)
select id from public.organizations
on conflict (organization_id) do nothing;

create table if not exists public.payroll_periods (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  period_month date not null,
  status varchar(20) not null default 'draft'
    check (status in ('draft','approved','exported')),
  created_by uuid references public.profiles(id) on delete set null,
  approved_by uuid references public.profiles(id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, period_month),
  check (date_trunc('month', period_month)::date = period_month)
);

create index if not exists idx_payroll_periods_org_month
  on public.payroll_periods(organization_id, period_month desc);

drop trigger if exists trg_payroll_periods_updated on public.payroll_periods;
create trigger trg_payroll_periods_updated
before update on public.payroll_periods
for each row execute function public.set_updated_at();

create table if not exists public.payroll_entries (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  period_id uuid not null references public.payroll_periods(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  base_salary_monthly numeric(12,2) not null default 0,
  prorated_base_salary numeric(12,2) not null default 0,
  expected_hours numeric(8,2) not null default 0,
  worked_hours numeric(8,2) not null default 0,
  overtime_hours numeric(8,2) not null default 0,
  supplementary_overtime_hours numeric(8,2) not null default 0,
  extraordinary_overtime_hours numeric(8,2) not null default 0,
  overtime_amount numeric(12,2) not null default 0,
  fixed_bonus numeric(12,2) not null default 0,
  fixed_discount numeric(12,2) not null default 0,
  net_total numeric(12,2) not null default 0,
  calculation_snapshot jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (period_id, profile_id),
  foreign key (organization_id, profile_id)
    references public.organization_users(organization_id, profile_id) on delete cascade
);

create index if not exists idx_payroll_entries_org_profile
  on public.payroll_entries(organization_id, profile_id);

drop trigger if exists trg_payroll_entries_updated on public.payroll_entries;
create trigger trg_payroll_entries_updated
before update on public.payroll_entries
for each row execute function public.set_updated_at();

create or replace function public.auth_can_manage_payroll(target_org uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select target_org = public.auth_org_id()
    and public.auth_has_role('owner','admin','hr_manager')
$$;

create or replace function public.auth_can_view_payroll_profile(target_org uuid, target_profile uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select target_org = public.auth_org_id()
    and (
      public.auth_has_role('owner','admin','hr_manager')
      or target_profile = auth.uid()
      or (
        public.auth_has_role('manager')
        and exists (
          select 1
          from public.organization_users ou
          where ou.organization_id = target_org
            and ou.profile_id = target_profile
            and (ou.manager_id = auth.uid() or ou.profile_id = auth.uid())
        )
      )
    )
$$;

alter table public.employee_compensation enable row level security;
alter table public.overtime_rules enable row level security;
alter table public.payroll_periods enable row level security;
alter table public.payroll_entries enable row level security;

drop policy if exists "employee_compensation: scoped read" on public.employee_compensation;
create policy "employee_compensation: scoped read"
  on public.employee_compensation for select
  using (public.auth_can_view_payroll_profile(organization_id, profile_id));

drop policy if exists "employee_compensation: payroll admins manage" on public.employee_compensation;
create policy "employee_compensation: payroll admins manage"
  on public.employee_compensation for all
  using (public.auth_can_manage_payroll(organization_id))
  with check (public.auth_can_manage_payroll(organization_id));

drop policy if exists "overtime_rules: payroll viewers read" on public.overtime_rules;
create policy "overtime_rules: payroll viewers read"
  on public.overtime_rules for select
  using (organization_id = public.auth_org_id());

drop policy if exists "overtime_rules: payroll admins manage" on public.overtime_rules;
create policy "overtime_rules: payroll admins manage"
  on public.overtime_rules for all
  using (public.auth_can_manage_payroll(organization_id))
  with check (public.auth_can_manage_payroll(organization_id));

drop policy if exists "payroll_periods: payroll viewers read" on public.payroll_periods;
create policy "payroll_periods: payroll viewers read"
  on public.payroll_periods for select
  using (organization_id = public.auth_org_id());

drop policy if exists "payroll_periods: payroll admins manage" on public.payroll_periods;
create policy "payroll_periods: payroll admins manage"
  on public.payroll_periods for all
  using (public.auth_can_manage_payroll(organization_id))
  with check (public.auth_can_manage_payroll(organization_id));

drop policy if exists "payroll_entries: scoped read" on public.payroll_entries;
create policy "payroll_entries: scoped read"
  on public.payroll_entries for select
  using (public.auth_can_view_payroll_profile(organization_id, profile_id));

drop policy if exists "payroll_entries: payroll admins manage" on public.payroll_entries;
create policy "payroll_entries: payroll admins manage"
  on public.payroll_entries for all
  using (public.auth_can_manage_payroll(organization_id))
  with check (public.auth_can_manage_payroll(organization_id));

revoke all on function public.auth_can_manage_payroll(uuid) from public;
grant execute on function public.auth_can_manage_payroll(uuid) to authenticated;

revoke all on function public.auth_can_view_payroll_profile(uuid, uuid) from public;
grant execute on function public.auth_can_view_payroll_profile(uuid, uuid) to authenticated;
