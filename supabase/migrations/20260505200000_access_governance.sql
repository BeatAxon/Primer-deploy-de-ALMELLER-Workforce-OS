-- =============================================================================
-- ALMELLER Workforce OS — Access governance layer
-- RBAC + granular permissions + operational scopes + platform super admin.
-- =============================================================================

-- Platform-level super admins are global identities. They still need explicit
-- organization access rows to operate inside a tenant.
create table if not exists public.platform_users (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  platform_role varchar(40) not null default 'platform_super_admin'
    check (platform_role in ('platform_super_admin')),
  status varchar(20) not null default 'active'
    check (status in ('active','suspended')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_platform_users_updated on public.platform_users;
create trigger trg_platform_users_updated
before update on public.platform_users
for each row execute function public.set_updated_at();

create or replace function public.auth_is_platform_super_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.platform_users pu
    where pu.profile_id = auth.uid()
      and pu.platform_role = 'platform_super_admin'
      and pu.status = 'active'
  )
$$;

create table if not exists public.platform_organization_access (
  profile_id uuid not null references public.profiles(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  access_level varchar(20) not null default 'admin'
    check (access_level in ('read','admin')),
  created_at timestamptz not null default now(),
  primary key (profile_id, organization_id)
);

create index if not exists idx_platform_org_access_org
  on public.platform_organization_access(organization_id);

create or replace function public.auth_platform_can_access_org(target_org_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.auth_is_platform_super_admin()
    and exists (
      select 1
      from public.platform_organization_access poa
      where poa.profile_id = auth.uid()
        and poa.organization_id = target_org_id
    )
$$;

create table if not exists public.permissions (
  key text primary key,
  module varchar(60) not null,
  action varchar(60) not null,
  description text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.role_permissions (
  organization_id uuid references public.organizations(id) on delete cascade,
  role varchar(20) not null check (role in ('owner','admin','hr_manager','manager','employee')),
  permission_key text not null references public.permissions(key) on delete cascade,
  allowed boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (organization_id, role, permission_key)
);

drop trigger if exists trg_role_permissions_updated on public.role_permissions;
create trigger trg_role_permissions_updated
before update on public.role_permissions
for each row execute function public.set_updated_at();

create table if not exists public.user_permission_overrides (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  permission_key text not null references public.permissions(key) on delete cascade,
  allowed boolean not null,
  reason text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (organization_id, profile_id, permission_key),
  foreign key (organization_id, profile_id)
    references public.organization_users(organization_id, profile_id) on delete cascade
);

drop trigger if exists trg_user_permission_overrides_updated on public.user_permission_overrides;
create trigger trg_user_permission_overrides_updated
before update on public.user_permission_overrides
for each row execute function public.set_updated_at();

alter table public.organization_users
  add column if not exists access_scope varchar(30) not null default 'self'
    check (access_scope in ('company','department','team','assigned','self'));

update public.organization_users
set access_scope = case
  when role in ('owner','admin','hr_manager') then 'company'
  when role = 'manager' then 'team'
  else 'self'
end
where access_scope = 'self';

create table if not exists public.manager_scopes (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  manager_id uuid not null references public.profiles(id) on delete cascade,
  scope_type varchar(30) not null check (scope_type in ('department','team','assigned_person')),
  department_id uuid references public.departments(id) on delete cascade,
  target_profile_id uuid references public.profiles(id) on delete cascade,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (organization_id, manager_id)
    references public.organization_users(organization_id, profile_id) on delete cascade,
  foreign key (organization_id, target_profile_id)
    references public.organization_users(organization_id, profile_id) on delete cascade,
  check (
    (scope_type = 'department' and department_id is not null and target_profile_id is null)
    or (scope_type in ('team','assigned_person') and target_profile_id is not null)
  )
);

create index if not exists idx_manager_scopes_manager
  on public.manager_scopes(organization_id, manager_id);

create table if not exists public.organization_modules (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  module_key varchar(60) not null,
  enabled boolean not null default true,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (organization_id, module_key)
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete set null,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target_table text,
  target_id text,
  metadata jsonb not null default '{}'::jsonb,
  ip_address inet,
  user_agent text,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_org_time
  on public.audit_logs(organization_id, created_at desc);
create index if not exists idx_audit_logs_actor_time
  on public.audit_logs(actor_id, created_at desc);
create index if not exists idx_audit_logs_action_time
  on public.audit_logs(action, created_at desc);

insert into public.permissions (key, module, action, description)
values
  ('employees.read','employees','read','Ver directorio y expedientes visibles'),
  ('employees.create','employees','create','Crear colaboradores y membresías'),
  ('employees.update','employees','update','Editar datos laborales permitidos'),
  ('employees.delete','employees','delete','Eliminar o desvincular colaboradores'),
  ('payroll.read','payroll','read','Ver nómina dentro del alcance'),
  ('payroll.export','payroll','export','Exportar nómina a Excel/PDF'),
  ('attendance.read','attendance','read','Ver asistencia propia'),
  ('attendance.team_read','attendance','team_read','Ver asistencia de equipo o área'),
  ('attendance.manage','attendance','manage','Corregir o gestionar asistencia'),
  ('leave_requests.approve','leave_requests','approve','Aprobar o rechazar solicitudes'),
  ('tasks.assign','tasks','assign','Crear y asignar tareas'),
  ('announcements.create','announcements','create','Publicar comunicados internos'),
  ('meetings.manage','meetings','manage','Crear y gestionar reuniones'),
  ('activity.read','activity','read','Ver actividad propia no invasiva'),
  ('activity.team_read','activity','team_read','Ver actividad agregada de equipo o área'),
  ('settings.manage','settings','manage','Administrar configuración del tenant'),
  ('documents.manage','documents','manage','Gestionar documentos laborales')
on conflict (key) do update
set module = excluded.module,
    action = excluded.action,
    description = excluded.description;

-- Default role matrix per tenant. Future tenants can override at org level.
insert into public.role_permissions (organization_id, role, permission_key, allowed)
select o.id, matrix.role, matrix.permission_key, true
from public.organizations o
cross join (
  values
    ('owner','employees.read'), ('owner','employees.create'), ('owner','employees.update'), ('owner','employees.delete'),
    ('owner','payroll.read'), ('owner','payroll.export'), ('owner','attendance.read'), ('owner','attendance.team_read'), ('owner','attendance.manage'),
    ('owner','leave_requests.approve'), ('owner','tasks.assign'), ('owner','announcements.create'), ('owner','meetings.manage'),
    ('owner','activity.read'), ('owner','activity.team_read'), ('owner','settings.manage'), ('owner','documents.manage'),
    ('admin','employees.read'), ('admin','employees.create'), ('admin','employees.update'), ('admin','employees.delete'),
    ('admin','payroll.read'), ('admin','payroll.export'), ('admin','attendance.read'), ('admin','attendance.team_read'), ('admin','attendance.manage'),
    ('admin','leave_requests.approve'), ('admin','tasks.assign'), ('admin','announcements.create'), ('admin','meetings.manage'),
    ('admin','activity.read'), ('admin','activity.team_read'), ('admin','settings.manage'), ('admin','documents.manage'),
    ('hr_manager','employees.read'), ('hr_manager','employees.create'), ('hr_manager','employees.update'),
    ('hr_manager','payroll.read'), ('hr_manager','payroll.export'), ('hr_manager','attendance.read'), ('hr_manager','attendance.team_read'), ('hr_manager','attendance.manage'),
    ('hr_manager','leave_requests.approve'), ('hr_manager','tasks.assign'), ('hr_manager','announcements.create'), ('hr_manager','meetings.manage'),
    ('hr_manager','activity.read'), ('hr_manager','documents.manage'),
    ('manager','employees.read'), ('manager','attendance.read'), ('manager','attendance.team_read'),
    ('manager','leave_requests.approve'), ('manager','tasks.assign'), ('manager','announcements.create'), ('manager','meetings.manage'),
    ('manager','activity.read'), ('manager','activity.team_read'),
    ('employee','employees.read'), ('employee','attendance.read'), ('employee','activity.read')
) as matrix(role, permission_key)
on conflict (organization_id, role, permission_key) do nothing;

create or replace function public.seed_access_defaults_for_organization()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.role_permissions (organization_id, role, permission_key, allowed)
  select new.id, matrix.role, matrix.permission_key, true
  from (
    values
      ('owner','employees.read'), ('owner','employees.create'), ('owner','employees.update'), ('owner','employees.delete'),
      ('owner','payroll.read'), ('owner','payroll.export'), ('owner','attendance.read'), ('owner','attendance.team_read'), ('owner','attendance.manage'),
      ('owner','leave_requests.approve'), ('owner','tasks.assign'), ('owner','announcements.create'), ('owner','meetings.manage'),
      ('owner','activity.read'), ('owner','activity.team_read'), ('owner','settings.manage'), ('owner','documents.manage'),
      ('admin','employees.read'), ('admin','employees.create'), ('admin','employees.update'), ('admin','employees.delete'),
      ('admin','payroll.read'), ('admin','payroll.export'), ('admin','attendance.read'), ('admin','attendance.team_read'), ('admin','attendance.manage'),
      ('admin','leave_requests.approve'), ('admin','tasks.assign'), ('admin','announcements.create'), ('admin','meetings.manage'),
      ('admin','activity.read'), ('admin','activity.team_read'), ('admin','settings.manage'), ('admin','documents.manage'),
      ('hr_manager','employees.read'), ('hr_manager','employees.create'), ('hr_manager','employees.update'),
      ('hr_manager','payroll.read'), ('hr_manager','payroll.export'), ('hr_manager','attendance.read'), ('hr_manager','attendance.team_read'), ('hr_manager','attendance.manage'),
      ('hr_manager','leave_requests.approve'), ('hr_manager','tasks.assign'), ('hr_manager','announcements.create'), ('hr_manager','meetings.manage'),
      ('hr_manager','activity.read'), ('hr_manager','documents.manage'),
      ('manager','employees.read'), ('manager','attendance.read'), ('manager','attendance.team_read'),
      ('manager','leave_requests.approve'), ('manager','tasks.assign'), ('manager','announcements.create'), ('manager','meetings.manage'),
      ('manager','activity.read'), ('manager','activity.team_read'),
      ('employee','employees.read'), ('employee','attendance.read'), ('employee','activity.read')
  ) as matrix(role, permission_key)
  on conflict (organization_id, role, permission_key) do nothing;

  insert into public.organization_modules (organization_id, module_key, enabled)
  select new.id, module_key, true
  from (values
    ('overview'), ('employees'), ('attendance'), ('payroll'), ('leave_requests'),
    ('announcements'), ('meetings'), ('messages'), ('tasks'), ('calendar'),
    ('settings'), ('documents'), ('activity')
  ) as modules(module_key)
  on conflict (organization_id, module_key) do nothing;

  return new;
end;
$$;

drop trigger if exists trg_seed_access_defaults_for_organization on public.organizations;
create trigger trg_seed_access_defaults_for_organization
after insert on public.organizations
for each row execute function public.seed_access_defaults_for_organization();

insert into public.organization_modules (organization_id, module_key, enabled)
select o.id, modules.module_key, true
from public.organizations o
cross join (values
  ('overview'), ('employees'), ('attendance'), ('payroll'), ('leave_requests'),
  ('announcements'), ('meetings'), ('messages'), ('tasks'), ('calendar'),
  ('settings'), ('documents'), ('activity')
) as modules(module_key)
on conflict (organization_id, module_key) do nothing;

-- =============================================================================
-- RLS
-- =============================================================================
alter table public.platform_users enable row level security;
alter table public.platform_organization_access enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.user_permission_overrides enable row level security;
alter table public.manager_scopes enable row level security;
alter table public.organization_modules enable row level security;
alter table public.audit_logs enable row level security;

drop policy if exists "platform_users: self or platform read" on public.platform_users;
create policy "platform_users: self or platform read"
  on public.platform_users for select
  using (profile_id = auth.uid() or public.auth_is_platform_super_admin());

drop policy if exists "platform_users: platform manages" on public.platform_users;
create policy "platform_users: platform manages"
  on public.platform_users for all
  using (public.auth_is_platform_super_admin())
  with check (public.auth_is_platform_super_admin());

drop policy if exists "platform_org_access: platform read" on public.platform_organization_access;
create policy "platform_org_access: platform read"
  on public.platform_organization_access for select
  using (profile_id = auth.uid() or public.auth_is_platform_super_admin());

drop policy if exists "platform_org_access: platform manages" on public.platform_organization_access;
create policy "platform_org_access: platform manages"
  on public.platform_organization_access for all
  using (public.auth_is_platform_super_admin())
  with check (public.auth_is_platform_super_admin());

drop policy if exists "permissions: authenticated read" on public.permissions;
create policy "permissions: authenticated read"
  on public.permissions for select
  using (auth.uid() is not null);

drop policy if exists "role_permissions: same org read" on public.role_permissions;
create policy "role_permissions: same org read"
  on public.role_permissions for select
  using (
    organization_id = public.auth_org_id()
    or public.auth_platform_can_access_org(organization_id)
  );

drop policy if exists "role_permissions: tenant admins manage" on public.role_permissions;
create policy "role_permissions: tenant admins manage"
  on public.role_permissions for all
  using (
    public.auth_platform_can_access_org(organization_id)
    or (organization_id = public.auth_org_id() and public.auth_has_role('owner','admin'))
  )
  with check (
    public.auth_platform_can_access_org(organization_id)
    or (organization_id = public.auth_org_id() and public.auth_has_role('owner','admin'))
  );

drop policy if exists "user_permission_overrides: same org read" on public.user_permission_overrides;
create policy "user_permission_overrides: same org read"
  on public.user_permission_overrides for select
  using (
    organization_id = public.auth_org_id()
    or public.auth_platform_can_access_org(organization_id)
  );

drop policy if exists "user_permission_overrides: admins manage" on public.user_permission_overrides;
create policy "user_permission_overrides: admins manage"
  on public.user_permission_overrides for all
  using (
    public.auth_platform_can_access_org(organization_id)
    or (organization_id = public.auth_org_id() and public.auth_has_role('owner','admin','hr_manager'))
  )
  with check (
    public.auth_platform_can_access_org(organization_id)
    or (organization_id = public.auth_org_id() and public.auth_has_role('owner','admin','hr_manager'))
  );

drop policy if exists "manager_scopes: same org read" on public.manager_scopes;
create policy "manager_scopes: same org read"
  on public.manager_scopes for select
  using (
    organization_id = public.auth_org_id()
    or public.auth_platform_can_access_org(organization_id)
  );

drop policy if exists "manager_scopes: admins manage" on public.manager_scopes;
create policy "manager_scopes: admins manage"
  on public.manager_scopes for all
  using (
    public.auth_platform_can_access_org(organization_id)
    or (organization_id = public.auth_org_id() and public.auth_has_role('owner','admin','hr_manager'))
  )
  with check (
    public.auth_platform_can_access_org(organization_id)
    or (organization_id = public.auth_org_id() and public.auth_has_role('owner','admin','hr_manager'))
  );

drop policy if exists "organization_modules: same org read" on public.organization_modules;
create policy "organization_modules: same org read"
  on public.organization_modules for select
  using (
    organization_id = public.auth_org_id()
    or public.auth_platform_can_access_org(organization_id)
  );

drop policy if exists "organization_modules: admins manage" on public.organization_modules;
create policy "organization_modules: admins manage"
  on public.organization_modules for all
  using (
    public.auth_platform_can_access_org(organization_id)
    or (organization_id = public.auth_org_id() and public.auth_has_role('owner','admin'))
  )
  with check (
    public.auth_platform_can_access_org(organization_id)
    or (organization_id = public.auth_org_id() and public.auth_has_role('owner','admin'))
  );

drop policy if exists "audit_logs: scoped read" on public.audit_logs;
create policy "audit_logs: scoped read"
  on public.audit_logs for select
  using (
    public.auth_platform_can_access_org(organization_id)
    or (organization_id = public.auth_org_id() and public.auth_has_role('owner','admin','hr_manager'))
  );

drop policy if exists "audit_logs: authenticated insert own action" on public.audit_logs;
create policy "audit_logs: authenticated insert own action"
  on public.audit_logs for insert
  with check (
    actor_id = auth.uid()
    and (
      organization_id = public.auth_org_id()
      or public.auth_platform_can_access_org(organization_id)
      or organization_id is null
    )
  );

drop policy if exists "org: platform assigned read" on public.organizations;
create policy "org: platform assigned read"
  on public.organizations for select
  using (public.auth_platform_can_access_org(id));

drop policy if exists "org: platform assigned update" on public.organizations;
create policy "org: platform assigned update"
  on public.organizations for update
  using (public.auth_platform_can_access_org(id))
  with check (public.auth_platform_can_access_org(id));

drop policy if exists "profiles: platform assigned org read" on public.profiles;
create policy "profiles: platform assigned org read"
  on public.profiles for select
  using (
    public.auth_is_platform_super_admin()
    and exists (
      select 1
      from public.organization_users ou
      where ou.profile_id = profiles.id
        and public.auth_platform_can_access_org(ou.organization_id)
    )
  );

drop policy if exists "org_users: platform assigned read" on public.organization_users;
create policy "org_users: platform assigned read"
  on public.organization_users for select
  using (public.auth_platform_can_access_org(organization_id));

drop policy if exists "org_users: platform assigned manage admins" on public.organization_users;
create policy "org_users: platform assigned manage admins"
  on public.organization_users for update
  using (
    public.auth_platform_can_access_org(organization_id)
    and role in ('owner','admin')
  )
  with check (
    public.auth_platform_can_access_org(organization_id)
    and role in ('owner','admin','hr_manager','manager','employee')
  );
