-- =============================================================================
-- Ecuador payroll compliance layer
-- -----------------------------------------------------------------------------
-- Adds configurable Ecuador payroll fields: IESS rates, SBU, decimos, reserve
-- funds, income-tax withholding, contractor invoice withholding and restricted
-- internal certificate access.
-- =============================================================================

alter table public.employee_compensation
  add column if not exists payroll_regime varchar(30) not null default 'employee',
  add column if not exists iess_applicable boolean not null default true,
  add column if not exists income_tax_withholding numeric(12,2) not null default 0,
  add column if not exists contractor_tax_withholding numeric(12,2) not null default 0,
  add column if not exists accrues_thirteenth boolean not null default true,
  add column if not exists accrues_fourteenth boolean not null default true,
  add column if not exists reserve_fund_monthly boolean not null default false;

do $$
begin
  alter table public.employee_compensation
    drop constraint if exists employee_compensation_payroll_regime_check;
  alter table public.employee_compensation
    add constraint employee_compensation_payroll_regime_check
    check (payroll_regime in ('employee','contractor_invoice'));

  alter table public.employee_compensation
    drop constraint if exists employee_compensation_income_tax_withholding_check;
  alter table public.employee_compensation
    add constraint employee_compensation_income_tax_withholding_check
    check (income_tax_withholding >= 0);

  alter table public.employee_compensation
    drop constraint if exists employee_compensation_contractor_tax_withholding_check;
  alter table public.employee_compensation
    add constraint employee_compensation_contractor_tax_withholding_check
    check (contractor_tax_withholding >= 0);
end $$;

alter table public.overtime_rules
  add column if not exists iess_employee_rate numeric(8,6) not null default 0.0945,
  add column if not exists iess_employer_rate numeric(8,6) not null default 0.1115,
  add column if not exists unified_basic_salary numeric(12,2) not null default 482.00;

do $$
begin
  alter table public.overtime_rules
    drop constraint if exists overtime_rules_iess_employee_rate_check;
  alter table public.overtime_rules
    add constraint overtime_rules_iess_employee_rate_check
    check (iess_employee_rate >= 0 and iess_employee_rate <= 1);

  alter table public.overtime_rules
    drop constraint if exists overtime_rules_iess_employer_rate_check;
  alter table public.overtime_rules
    add constraint overtime_rules_iess_employer_rate_check
    check (iess_employer_rate >= 0 and iess_employer_rate <= 1);

  alter table public.overtime_rules
    drop constraint if exists overtime_rules_unified_basic_salary_check;
  alter table public.overtime_rules
    add constraint overtime_rules_unified_basic_salary_check
    check (unified_basic_salary >= 0);
end $$;

alter table public.payroll_entries
  add column if not exists iess_base numeric(12,2) not null default 0,
  add column if not exists employee_iess_contribution numeric(12,2) not null default 0,
  add column if not exists employer_iess_contribution numeric(12,2) not null default 0,
  add column if not exists thirteenth_accrual numeric(12,2) not null default 0,
  add column if not exists fourteenth_accrual numeric(12,2) not null default 0,
  add column if not exists reserve_fund_amount numeric(12,2) not null default 0,
  add column if not exists income_tax_withholding numeric(12,2) not null default 0,
  add column if not exists contractor_tax_withholding numeric(12,2) not null default 0;

create table if not exists public.payroll_certificate_access (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  certificate_type varchar(40) not null default 'internal_iess_contribution'
    check (certificate_type in ('internal_iess_contribution','payroll_summary')),
  granted_by uuid references public.profiles(id) on delete set null,
  granted_at timestamptz not null default now(),
  primary key (organization_id, profile_id, certificate_type),
  foreign key (organization_id, profile_id)
    references public.organization_users(organization_id, profile_id) on delete cascade
);

create index if not exists idx_payroll_certificate_access_profile
  on public.payroll_certificate_access(organization_id, profile_id);

alter table public.payroll_certificate_access enable row level security;

drop policy if exists "payroll_certificate_access: scoped read" on public.payroll_certificate_access;
create policy "payroll_certificate_access: scoped read"
  on public.payroll_certificate_access for select
  using (
    public.auth_can_manage_payroll(organization_id)
    or (
      organization_id = public.auth_org_id()
      and profile_id = auth.uid()
    )
  );

drop policy if exists "payroll_certificate_access: payroll admins manage" on public.payroll_certificate_access;
create policy "payroll_certificate_access: payroll admins manage"
  on public.payroll_certificate_access for all
  using (public.auth_can_manage_payroll(organization_id))
  with check (public.auth_can_manage_payroll(organization_id));
