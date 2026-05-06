-- =============================================================================
-- Employee records hardening
-- -----------------------------------------------------------------------------
-- Keeps global identity in profiles, membership/labor basics in organization_users,
-- payroll in employee_compensation, and sensitive dossier fields in scoped tables.
-- =============================================================================

create table if not exists public.employee_details (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  identity_document varchar(40),
  personal_phone varchar(40),
  emergency_phone varchar(40),
  personal_email varchar(255),
  address text,
  birth_date date,
  nationality varchar(80),
  marital_status varchar(30)
    check (marital_status is null or marital_status in ('single','married','divorced','widowed','domestic_partnership','other')),
  emergency_contact_name varchar(160),
  emergency_contact_relationship varchar(80),
  work_modality varchar(30) not null default 'onsite'
    check (work_modality in ('onsite','remote','hybrid','field')),
  payment_method varchar(30)
    check (payment_method is null or payment_method in ('bank_transfer','cash','check','other')),
  bank_name varchar(120),
  bank_account_number varchar(80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (organization_id, profile_id),
  foreign key (organization_id, profile_id)
    references public.organization_users(organization_id, profile_id) on delete cascade
);

create index if not exists idx_employee_details_identity_document
  on public.employee_details(organization_id, identity_document)
  where identity_document is not null;

drop trigger if exists trg_employee_details_updated on public.employee_details;
create trigger trg_employee_details_updated
before update on public.employee_details
for each row execute function public.set_updated_at();

create table if not exists public.employee_hr_private (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  hr_observations text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (organization_id, profile_id),
  foreign key (organization_id, profile_id)
    references public.organization_users(organization_id, profile_id) on delete cascade
);

drop trigger if exists trg_employee_hr_private_updated on public.employee_hr_private;
create trigger trg_employee_hr_private_updated
before update on public.employee_hr_private
for each row execute function public.set_updated_at();

alter table public.employee_details enable row level security;
alter table public.employee_hr_private enable row level security;

drop policy if exists "employee_details: self or hr read" on public.employee_details;
create policy "employee_details: self or hr read"
  on public.employee_details for select
  using (
    organization_id = public.auth_org_id()
    and (
      profile_id = auth.uid()
      or public.auth_has_role('owner','admin','hr_manager')
    )
  );

drop policy if exists "employee_details: self or hr insert" on public.employee_details;
create policy "employee_details: self or hr insert"
  on public.employee_details for insert
  with check (
    organization_id = public.auth_org_id()
    and (
      profile_id = auth.uid()
      or public.auth_has_role('owner','admin','hr_manager')
    )
  );

drop policy if exists "employee_details: self or hr update" on public.employee_details;
create policy "employee_details: self or hr update"
  on public.employee_details for update
  using (
    organization_id = public.auth_org_id()
    and (
      profile_id = auth.uid()
      or public.auth_has_role('owner','admin','hr_manager')
    )
  )
  with check (
    organization_id = public.auth_org_id()
    and (
      profile_id = auth.uid()
      or public.auth_has_role('owner','admin','hr_manager')
    )
  );

drop policy if exists "employee_hr_private: hr read" on public.employee_hr_private;
create policy "employee_hr_private: hr read"
  on public.employee_hr_private for select
  using (
    organization_id = public.auth_org_id()
    and public.auth_has_role('owner','admin','hr_manager')
  );

drop policy if exists "employee_hr_private: hr manage" on public.employee_hr_private;
create policy "employee_hr_private: hr manage"
  on public.employee_hr_private for all
  using (
    organization_id = public.auth_org_id()
    and public.auth_has_role('owner','admin','hr_manager')
  )
  with check (
    organization_id = public.auth_org_id()
    and public.auth_has_role('owner','admin','hr_manager')
  );
