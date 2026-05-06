-- =============================================================================
-- ALMELLER Workforce OS — Schema base (PostgreSQL / Supabase)
-- Arquitectura: SaaS B2B multitenant desde día 1.
-- =============================================================================
--
-- DECISIONES DE ARQUITECTURA
-- ---------------------------------------------------------------------------
-- 1) profiles           : identidad humana global, 1:1 con auth.users.
--                         Contiene datos personales (nombre, email, avatar).
--                         Email UNIQUE global a nivel identidad (no por org).
--
-- 2) organization_users : absorbe la tabla "employees". Es la fila de
--                         membresía+empleo de un profile dentro de una org.
--                         Contiene rol, departamento, puesto, fecha de
--                         ingreso, manager, estado laboral. Un profile puede
--                         tener varias filas (multi-org) en el futuro.
--
-- 3) profiles.current_organization_id : tenant activo del usuario.
--                         Todas las policies RLS lo usan vía auth_org_id().
--
-- 4) Todas las tablas de negocio llevan organization_id denormalizado para
--    que RLS pueda filtrar por tenant sin joins.
--
-- 5) Workforce analytics NO invasivo: activity_snapshots solo registra
--    estado (active/meeting/paused/offline), focus_score y categoría de
--    herramienta. Nunca teclas, ventanas, URLs ni screenshots.
-- =============================================================================

create extension if not exists "pgcrypto";

-- =============================================================================
-- HELPERS / TRIGGERS GENÉRICOS
-- =============================================================================

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- =============================================================================
-- 1. ORGANIZATIONS
-- =============================================================================
create table public.organizations (
  id          uuid primary key default gen_random_uuid(),
  name        varchar(255) not null,
  slug        varchar(100) unique,
  domain      varchar(255) unique,
  plan        varchar(50)  not null default 'pro'
              check (plan in ('trial','pro','enterprise')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create trigger trg_organizations_updated
before update on public.organizations
for each row execute function public.set_updated_at();

-- =============================================================================
-- 2. PROFILES (identidad humana, 1:1 con auth.users)
-- =============================================================================
create table public.profiles (
  id                        uuid primary key references auth.users(id) on delete cascade,
  email                     varchar(255) not null unique,
  first_name                varchar(100),
  last_name                 varchar(100),
  avatar_url                text,
  current_organization_id   uuid references public.organizations(id) on delete set null,
  created_at                timestamptz not null default now(),
  updated_at                timestamptz not null default now()
);

create index idx_profiles_current_org on public.profiles(current_organization_id);

create trigger trg_profiles_updated
before update on public.profiles
for each row execute function public.set_updated_at();

-- =============================================================================
-- 3. DEPARTMENTS (por organización)
-- =============================================================================
create table public.departments (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references public.organizations(id) on delete cascade,
  name             varchar(100) not null,
  parent_id        uuid references public.departments(id) on delete set null,
  manager_id       uuid,  -- FK se agrega después (depende de organization_users)
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (organization_id, name)
);

create index idx_departments_org on public.departments(organization_id);

create trigger trg_departments_updated
before update on public.departments
for each row execute function public.set_updated_at();

-- =============================================================================
-- 4. ORGANIZATION_USERS (absorbe "employees" — membresía+empleo)
-- =============================================================================
create table public.organization_users (
  organization_id    uuid not null references public.organizations(id) on delete cascade,
  profile_id         uuid not null references public.profiles(id)      on delete cascade,
  role               varchar(20) not null
                     check (role in ('owner','admin','hr','manager','employee')),
  department_id      uuid references public.departments(id) on delete set null,
  manager_id         uuid,  -- referencia a otro profile dentro de la misma org
  job_title          varchar(150),
  employment_status  varchar(20) not null default 'active'
                     check (employment_status in ('active','on_leave','suspended','terminated')),
  hire_date          date,
  terminated_at      date,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  primary key (organization_id, profile_id)
);

-- FK diferida para manager_id (debe ser miembro de la misma org)
alter table public.organization_users
  add constraint fk_org_users_manager
  foreign key (organization_id, manager_id)
  references public.organization_users(organization_id, profile_id)
  on delete set null;

-- FK diferida de departments.manager_id
alter table public.departments
  add constraint fk_departments_manager
  foreign key (organization_id, manager_id)
  references public.organization_users(organization_id, profile_id)
  on delete set null;

create index idx_org_users_profile       on public.organization_users(profile_id);
create index idx_org_users_org_role      on public.organization_users(organization_id, role);
create index idx_org_users_department    on public.organization_users(organization_id, department_id);
create index idx_org_users_manager       on public.organization_users(organization_id, manager_id);

create trigger trg_org_users_updated
before update on public.organization_users
for each row execute function public.set_updated_at();

-- =============================================================================
-- 5. WORK_SCHEDULES
-- =============================================================================
create table public.work_schedules (
  id                  uuid primary key default gen_random_uuid(),
  organization_id     uuid not null references public.organizations(id) on delete cascade,
  name                varchar(100) not null,
  starts_at           time not null default '09:00',
  ends_at             time not null default '18:00',
  late_grace_minutes  integer not null default 15 check (late_grace_minutes >= 0),
  target_break_minutes integer not null default 60 check (target_break_minutes >= 0),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  unique (organization_id, name)
);

create index idx_work_schedules_org on public.work_schedules(organization_id);

create trigger trg_work_schedules_updated
before update on public.work_schedules
for each row execute function public.set_updated_at();

alter table public.organization_users
  add column if not exists schedule_id uuid references public.work_schedules(id) on delete set null;

-- =============================================================================
-- 6. ATTENDANCE_LOGS
-- =============================================================================
create or replace function public.recalculate_attendance_log()
returns trigger language plpgsql as $$
declare
  worked_minutes integer;
begin
  if new.clock_in is not null and new.scheduled_start_at is not null then
    new.late_minutes :=
      greatest(0, floor(extract(epoch from (new.clock_in - new.scheduled_start_at)) / 60)::int);
    if new.status = 'present' and new.late_minutes > 0 then
      new.status = 'late';
    end if;
  else
    new.late_minutes = coalesce(new.late_minutes, 0);
  end if;

  if new.clock_in is not null and new.clock_out is not null then
    worked_minutes :=
      greatest(
        0,
        floor(extract(epoch from (new.clock_out - new.clock_in)) / 60)::int
        - coalesce(new.break_minutes, 0)
      );
    new.total_hours = round((worked_minutes::numeric / 60), 2);
    new.active_minutes = worked_minutes;
    new.idle_minutes = coalesce(new.break_minutes, 0);
    new.missing_clock_out = false;
  else
    new.total_hours = null;
    new.active_minutes = 0;
    new.idle_minutes = coalesce(new.break_minutes, 0);
    new.missing_clock_out = new.clock_in is not null and new.clock_out is null;
  end if;

  return new;
end;
$$;

create table public.attendance_logs (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references public.organizations(id) on delete cascade,
  profile_id       uuid not null references public.profiles(id)      on delete cascade,
  work_date        date not null,
  scheduled_start_at timestamptz,
  scheduled_end_at   timestamptz,
  clock_in         timestamptz,
  clock_out        timestamptz,
  break_started_at timestamptz,
  break_minutes    integer not null default 0 check (break_minutes >= 0),
  status           varchar(20) not null default 'present'
                   check (status in ('present','late','absent','on_leave','remote')),
  total_hours      numeric(5,2),
  active_minutes   integer not null default 0 check (active_minutes >= 0),
  idle_minutes     integer not null default 0 check (idle_minutes >= 0),
  late_minutes     integer not null default 0 check (late_minutes >= 0),
  missing_clock_out boolean not null default false,
  notes            text,
  source           varchar(20) not null default 'web'
                   check (source in ('web','mobile','kiosk','integration')),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  foreign key (organization_id, profile_id)
    references public.organization_users(organization_id, profile_id) on delete cascade,
  unique (profile_id, work_date)
);

create index idx_attendance_org_date     on public.attendance_logs(organization_id, work_date);
create index idx_attendance_profile_date on public.attendance_logs(profile_id, work_date desc);

create trigger trg_attendance_rollup
before insert or update on public.attendance_logs
for each row execute function public.recalculate_attendance_log();

create trigger trg_attendance_updated
before update on public.attendance_logs
for each row execute function public.set_updated_at();

-- =============================================================================
-- 7. LEAVE_REQUESTS
-- =============================================================================
create table public.leave_requests (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references public.organizations(id) on delete cascade,
  profile_id       uuid not null references public.profiles(id)      on delete cascade,
  type             varchar(30) not null
                   check (type in ('vacation','sick','personal','remote','unpaid','other')),
  start_date       date not null,
  end_date         date not null,
  status           varchar(20) not null default 'pending'
                   check (status in ('pending','approved','rejected','cancelled')),
  approver_id      uuid references public.profiles(id) on delete set null,
  reason           text,
  decision_note    text,
  decided_at       timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  foreign key (organization_id, profile_id)
    references public.organization_users(organization_id, profile_id) on delete cascade,
  check (end_date >= start_date)
);

create index idx_leave_org_status      on public.leave_requests(organization_id, status);
create index idx_leave_profile_created on public.leave_requests(profile_id, created_at desc);

create trigger trg_leave_updated
before update on public.leave_requests
for each row execute function public.set_updated_at();

-- =============================================================================
-- 7. ANNOUNCEMENTS (comunicación interna)
-- =============================================================================
create table public.announcements (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references public.organizations(id) on delete cascade,
  author_id        uuid not null references public.profiles(id)      on delete restrict,
  title            varchar(255) not null,
  body             text not null,
  audience         varchar(20) not null default 'all'
                   check (audience in ('all','department','managers','custom')),
  department_id    uuid references public.departments(id) on delete set null,
  pinned           boolean not null default false,
  published_at     timestamptz not null default now(),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index idx_announcements_org_published
  on public.announcements(organization_id, published_at desc);

create trigger trg_announcements_updated
before update on public.announcements
for each row execute function public.set_updated_at();

-- =============================================================================
-- 8. MEETINGS (calendario / reuniones)
-- =============================================================================
create table public.meetings (
  id                  uuid primary key default gen_random_uuid(),
  organization_id     uuid not null references public.organizations(id) on delete cascade,
  organizer_id        uuid not null references public.profiles(id)      on delete restrict,
  title               varchar(255) not null,
  description         text,
  starts_at           timestamptz not null,
  ends_at             timestamptz not null,
  location            varchar(255),
  external_event_url  text,  -- Google Meet / Teams link
  provider            varchar(20) check (provider in ('internal','google','microsoft')),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  check (ends_at > starts_at)
);

create index idx_meetings_org_starts on public.meetings(organization_id, starts_at);

create trigger trg_meetings_updated
before update on public.meetings
for each row execute function public.set_updated_at();

create table public.meeting_participants (
  meeting_id   uuid not null references public.meetings(id) on delete cascade,
  profile_id   uuid not null references public.profiles(id) on delete cascade,
  response     varchar(20) not null default 'pending'
               check (response in ('pending','accepted','declined','tentative')),
  primary key (meeting_id, profile_id)
);

create index idx_meeting_participants_profile on public.meeting_participants(profile_id);

-- =============================================================================
-- 9. ACTIVITY_SNAPSHOTS (workforce analytics NO invasivo)
-- =============================================================================
-- Solo registra estado agregado + focus_score + categoría de herramienta.
-- Explícitamente prohibido almacenar: teclas, ventanas, URLs, screenshots.
-- =============================================================================
create table public.activity_snapshots (
  id                   uuid primary key default gen_random_uuid(),
  organization_id      uuid not null references public.organizations(id) on delete cascade,
  profile_id           uuid not null references public.profiles(id)      on delete cascade,
  captured_at          timestamptz not null default now(),
  status               varchar(20) not null
                       check (status in ('active','meeting','paused','offline')),
  focus_score          smallint check (focus_score between 0 and 100),
  tool_category        varchar(50)
                       check (tool_category in
                         ('productivity','communication','design','development',
                          'browsing','generic','offline')),
  foreign key (organization_id, profile_id)
    references public.organization_users(organization_id, profile_id) on delete cascade
);

create index idx_activity_profile_time on public.activity_snapshots(profile_id, captured_at desc);
create index idx_activity_org_time     on public.activity_snapshots(organization_id, captured_at desc);

-- =============================================================================
-- HELPERS DE AUTH PARA RLS
-- =============================================================================

create or replace function public.auth_org_id()
returns uuid language sql stable security definer set search_path = public as $$
  select current_organization_id from public.profiles where id = auth.uid()
$$;

create or replace function public.auth_role()
returns text language sql stable security definer set search_path = public as $$
  select ou.role
  from public.organization_users ou
  join public.profiles p
    on p.id = ou.profile_id
   and p.current_organization_id = ou.organization_id
  where ou.profile_id = auth.uid()
$$;

create or replace function public.auth_has_role(variadic roles text[])
returns boolean language sql stable security definer set search_path = public as $$
  select public.auth_role() = any(roles)
$$;

-- =============================================================================
-- TRIGGER: handle_new_user — sincroniza auth.users -> profiles
-- =============================================================================
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, first_name, last_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'first_name', ''),
    coalesce(new.raw_user_meta_data->>'last_name',  ''),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =============================================================================
-- ROW LEVEL SECURITY
-- =============================================================================

alter table public.organizations        enable row level security;
alter table public.profiles              enable row level security;
alter table public.organization_users    enable row level security;
alter table public.departments           enable row level security;
alter table public.attendance_logs       enable row level security;
alter table public.leave_requests        enable row level security;
alter table public.announcements         enable row level security;
alter table public.meetings              enable row level security;
alter table public.meeting_participants  enable row level security;
alter table public.activity_snapshots    enable row level security;

-- ---- organizations ----------------------------------------------------------
create policy "org: members read own org"
  on public.organizations for select
  using (id = public.auth_org_id());

create policy "org: owner/admin updates"
  on public.organizations for update
  using (id = public.auth_org_id() and public.auth_has_role('owner','admin'))
  with check (id = public.auth_org_id());

-- ---- profiles --------------------------------------------------------------
-- Ver: uno mismo, o profiles que comparten org contigo.
create policy "profiles: self or same org"
  on public.profiles for select
  using (
    id = auth.uid()
    or exists (
      select 1 from public.organization_users ou
      where ou.profile_id = profiles.id
        and ou.organization_id = public.auth_org_id()
    )
  );

create policy "profiles: insert self"
  on public.profiles for insert
  with check (id = auth.uid());

create policy "profiles: update self"
  on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());

-- ---- organization_users ----------------------------------------------------
create policy "org_users: same org read"
  on public.organization_users for select
  using (organization_id = public.auth_org_id());

create policy "org_users: admin/owner/hr manage"
  on public.organization_users for all
  using (
    organization_id = public.auth_org_id()
    and public.auth_has_role('owner','admin','hr')
  )
  with check (
    organization_id = public.auth_org_id()
    and public.auth_has_role('owner','admin','hr')
  );

-- ---- departments -----------------------------------------------------------
create policy "departments: same org read"
  on public.departments for select
  using (organization_id = public.auth_org_id());

create policy "departments: admin/hr manage"
  on public.departments for all
  using (
    organization_id = public.auth_org_id()
    and public.auth_has_role('owner','admin','hr')
  )
  with check (
    organization_id = public.auth_org_id()
    and public.auth_has_role('owner','admin','hr')
  );

-- ---- attendance_logs -------------------------------------------------------
create policy "attendance: self read"
  on public.attendance_logs for select
  using (profile_id = auth.uid());

create policy "attendance: managers read org"
  on public.attendance_logs for select
  using (
    organization_id = public.auth_org_id()
    and public.auth_has_role('owner','admin','hr','manager')
  );

create policy "attendance: self insert"
  on public.attendance_logs for insert
  with check (
    profile_id = auth.uid()
    and organization_id = public.auth_org_id()
  );

create policy "attendance: self update same day"
  on public.attendance_logs for update
  using (profile_id = auth.uid() and work_date = current_date)
  with check (profile_id = auth.uid());

create policy "attendance: hr/admin update"
  on public.attendance_logs for update
  using (
    organization_id = public.auth_org_id()
    and public.auth_has_role('owner','admin','hr')
  );

-- ---- leave_requests --------------------------------------------------------
create policy "leave: self read"
  on public.leave_requests for select
  using (profile_id = auth.uid());

create policy "leave: managers read org"
  on public.leave_requests for select
  using (
    organization_id = public.auth_org_id()
    and public.auth_has_role('owner','admin','hr','manager')
  );

create policy "leave: self insert"
  on public.leave_requests for insert
  with check (
    profile_id = auth.uid()
    and organization_id = public.auth_org_id()
  );

-- Autor puede cancelar mientras siga pendiente.
create policy "leave: self cancel while pending"
  on public.leave_requests for update
  using (profile_id = auth.uid() and status = 'pending')
  with check (profile_id = auth.uid());

-- Manager/HR/admin/owner aprueban, rechazan o editan.
create policy "leave: approvers update"
  on public.leave_requests for update
  using (
    organization_id = public.auth_org_id()
    and public.auth_has_role('owner','admin','hr','manager')
  )
  with check (organization_id = public.auth_org_id());

-- ---- announcements ---------------------------------------------------------
create policy "announcements: same org read"
  on public.announcements for select
  using (organization_id = public.auth_org_id());

create policy "announcements: authors publish"
  on public.announcements for insert
  with check (
    organization_id = public.auth_org_id()
    and author_id = auth.uid()
    and public.auth_has_role('owner','admin','hr','manager')
  );

create policy "announcements: author updates"
  on public.announcements for update
  using (author_id = auth.uid() and organization_id = public.auth_org_id())
  with check (author_id = auth.uid());

create policy "announcements: admin updates"
  on public.announcements for update
  using (
    organization_id = public.auth_org_id()
    and public.auth_has_role('owner','admin','hr')
  );

-- ---- meetings --------------------------------------------------------------
create policy "meetings: same org read"
  on public.meetings for select
  using (organization_id = public.auth_org_id());

create policy "meetings: org members create"
  on public.meetings for insert
  with check (
    organization_id = public.auth_org_id()
    and organizer_id = auth.uid()
  );

create policy "meetings: organizer updates"
  on public.meetings for update
  using (organizer_id = auth.uid() and organization_id = public.auth_org_id())
  with check (organizer_id = auth.uid());

create policy "meetings: organizer deletes"
  on public.meetings for delete
  using (organizer_id = auth.uid() and organization_id = public.auth_org_id());

-- ---- meeting_participants --------------------------------------------------
create policy "mtg_participants: read own or org organizer"
  on public.meeting_participants for select
  using (
    profile_id = auth.uid()
    or exists (
      select 1 from public.meetings m
      where m.id = meeting_participants.meeting_id
        and m.organization_id = public.auth_org_id()
    )
  );

create policy "mtg_participants: organizer manages"
  on public.meeting_participants for all
  using (
    exists (
      select 1 from public.meetings m
      where m.id = meeting_participants.meeting_id
        and m.organizer_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.meetings m
      where m.id = meeting_participants.meeting_id
        and m.organizer_id = auth.uid()
    )
  );

create policy "mtg_participants: self responds"
  on public.meeting_participants for update
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());

-- ---- activity_snapshots ----------------------------------------------------
create policy "activity: self read"
  on public.activity_snapshots for select
  using (profile_id = auth.uid());

create policy "activity: managers read org"
  on public.activity_snapshots for select
  using (
    organization_id = public.auth_org_id()
    and public.auth_has_role('owner','admin','hr','manager')
  );

create policy "activity: self insert"
  on public.activity_snapshots for insert
  with check (
    profile_id = auth.uid()
    and organization_id = public.auth_org_id()
  );
