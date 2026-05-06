-- =============================================================================
-- ALMELLER Workforce OS — Non-invasive device monitoring foundation
-- -----------------------------------------------------------------------------
-- Workforce analytics only. Explicitly forbidden: keylogging, screenshots,
-- screen recording, private content, sensitive URLs, hidden monitoring.
-- =============================================================================

create table if not exists public.devices (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  device_fingerprint_hash text not null,
  display_name varchar(160) not null,
  platform varchar(40) not null default 'unknown'
    check (platform in ('windows','macos','linux','ios','android','web','unknown')),
  agent_version varchar(80),
  status varchar(20) not null default 'offline'
    check (status in ('active','idle','on_break','offline')),
  last_seen_at timestamptz,
  last_heartbeat_id uuid,
  registered_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, device_fingerprint_hash)
);

create index if not exists idx_devices_org_status_seen
  on public.devices(organization_id, status, last_seen_at desc);

drop trigger if exists trg_devices_updated on public.devices;
create trigger trg_devices_updated
before update on public.devices
for each row execute function public.set_updated_at();

create table if not exists public.device_assignments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  device_id uuid not null references public.devices(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  assigned_by uuid references public.profiles(id) on delete set null,
  assigned_at timestamptz not null default now(),
  revoked_at timestamptz,
  is_primary boolean not null default false,
  foreign key (organization_id, profile_id)
    references public.organization_users(organization_id, profile_id) on delete cascade,
  unique (organization_id, device_id, profile_id, assigned_at)
);

create index if not exists idx_device_assignments_profile_active
  on public.device_assignments(organization_id, profile_id)
  where revoked_at is null;
create index if not exists idx_device_assignments_device_active
  on public.device_assignments(organization_id, device_id)
  where revoked_at is null;

create table if not exists public.device_heartbeats (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  device_id uuid not null references public.devices(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  received_at timestamptz not null default now(),
  captured_at timestamptz not null default now(),
  status varchar(20) not null check (status in ('active','idle','on_break','offline')),
  focus_score smallint check (focus_score between 0 and 100),
  tool_category varchar(50)
    check (
      tool_category is null
      or tool_category in ('coding','docs','meeting','email','crm','design','support','finance','generic','offline')
    ),
  active_seconds integer not null default 0 check (active_seconds >= 0 and active_seconds <= 86400),
  idle_seconds integer not null default 0 check (idle_seconds >= 0 and idle_seconds <= 86400),
  collaboration_seconds integer not null default 0 check (collaboration_seconds >= 0 and collaboration_seconds <= 86400),
  focus_seconds integer not null default 0 check (focus_seconds >= 0 and focus_seconds <= 86400),
  source_client varchar(40) not null default 'desktop_companion'
    check (source_client in ('web','desktop_companion','mobile','integration')),
  agent_version varchar(80),
  consent_version varchar(40) not null default '2026-05-non-invasive-v1',
  metadata jsonb not null default '{}'::jsonb,
  foreign key (organization_id, profile_id)
    references public.organization_users(organization_id, profile_id) on delete cascade
);

create index if not exists idx_device_heartbeats_org_time
  on public.device_heartbeats(organization_id, captured_at desc);
create index if not exists idx_device_heartbeats_device_time
  on public.device_heartbeats(device_id, captured_at desc);
create index if not exists idx_device_heartbeats_profile_time
  on public.device_heartbeats(profile_id, captured_at desc);

create table if not exists public.activity_sessions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  device_id uuid references public.devices(id) on delete set null,
  started_at timestamptz not null,
  ended_at timestamptz,
  status varchar(20) not null check (status in ('active','idle','on_break','offline')),
  tool_category varchar(50)
    check (
      tool_category is null
      or tool_category in ('coding','docs','meeting','email','crm','design','support','finance','generic','offline')
    ),
  active_seconds integer not null default 0 check (active_seconds >= 0),
  idle_seconds integer not null default 0 check (idle_seconds >= 0),
  focus_seconds integer not null default 0 check (focus_seconds >= 0),
  collaboration_seconds integer not null default 0 check (collaboration_seconds >= 0),
  heartbeat_count integer not null default 0 check (heartbeat_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (organization_id, profile_id)
    references public.organization_users(organization_id, profile_id) on delete cascade
);

create index if not exists idx_activity_sessions_profile_started
  on public.activity_sessions(profile_id, started_at desc);
create index if not exists idx_activity_sessions_org_started
  on public.activity_sessions(organization_id, started_at desc);

drop trigger if exists trg_activity_sessions_updated on public.activity_sessions;
create trigger trg_activity_sessions_updated
before update on public.activity_sessions
for each row execute function public.set_updated_at();

alter table public.activity_snapshots
  add column if not exists device_id uuid references public.devices(id) on delete set null,
  add column if not exists heartbeat_id uuid references public.device_heartbeats(id) on delete set null;

create index if not exists idx_activity_snapshots_device_time
  on public.activity_snapshots(device_id, captured_at desc);

create or replace function public.apply_device_heartbeat_rollup()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  session_id uuid;
begin
  update public.devices
  set
    status = new.status,
    last_seen_at = new.captured_at,
    last_heartbeat_id = new.id,
    agent_version = coalesce(new.agent_version, agent_version)
  where id = new.device_id
    and organization_id = new.organization_id;

  select s.id into session_id
  from public.activity_sessions s
  where s.organization_id = new.organization_id
    and s.profile_id = new.profile_id
    and (s.device_id = new.device_id or (s.device_id is null and new.device_id is null))
    and s.status = new.status
    and coalesce(s.tool_category, '') = coalesce(new.tool_category, '')
    and s.ended_at is not null
    and s.ended_at >= new.captured_at - interval '20 minutes'
  order by s.ended_at desc
  limit 1;

  if session_id is null then
    insert into public.activity_sessions (
      organization_id, profile_id, device_id, started_at, ended_at, status,
      tool_category, active_seconds, idle_seconds, focus_seconds,
      collaboration_seconds, heartbeat_count
    )
    values (
      new.organization_id, new.profile_id, new.device_id, new.captured_at, new.captured_at,
      new.status, new.tool_category, new.active_seconds, new.idle_seconds,
      new.focus_seconds, new.collaboration_seconds, 1
    );
  else
    update public.activity_sessions
    set
      ended_at = greatest(ended_at, new.captured_at),
      active_seconds = active_seconds + new.active_seconds,
      idle_seconds = idle_seconds + new.idle_seconds,
      focus_seconds = focus_seconds + new.focus_seconds,
      collaboration_seconds = collaboration_seconds + new.collaboration_seconds,
      heartbeat_count = heartbeat_count + 1
    where id = session_id;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_apply_device_heartbeat_rollup on public.device_heartbeats;
create trigger trg_apply_device_heartbeat_rollup
after insert on public.device_heartbeats
for each row execute function public.apply_device_heartbeat_rollup();

alter table public.devices enable row level security;
alter table public.device_assignments enable row level security;
alter table public.device_heartbeats enable row level security;
alter table public.activity_sessions enable row level security;

drop policy if exists "devices: scoped read" on public.devices;
create policy "devices: scoped read"
  on public.devices for select
  using (
    organization_id = public.auth_org_id()
    and (
      public.auth_has_role('owner','admin','hr_manager')
      or exists (
        select 1 from public.device_assignments da
        where da.device_id = devices.id
          and da.profile_id = auth.uid()
          and da.revoked_at is null
      )
      or (
        public.auth_has_role('manager')
        and exists (
          select 1
          from public.device_assignments da
          join public.organization_users ou
            on ou.organization_id = da.organization_id
           and ou.profile_id = da.profile_id
          where da.device_id = devices.id
            and da.revoked_at is null
            and ou.manager_id = auth.uid()
        )
      )
    )
  );

drop policy if exists "devices: self register" on public.devices;
create policy "devices: self register"
  on public.devices for insert
  with check (
    organization_id = public.auth_org_id()
    and registered_by = auth.uid()
  );

drop policy if exists "devices: self or admins update" on public.devices;
create policy "devices: self or admins update"
  on public.devices for update
  using (
    organization_id = public.auth_org_id()
    and (
      registered_by = auth.uid()
      or public.auth_has_role('owner','admin','hr_manager')
    )
  )
  with check (organization_id = public.auth_org_id());

drop policy if exists "device_assignments: scoped read" on public.device_assignments;
create policy "device_assignments: scoped read"
  on public.device_assignments for select
  using (
    organization_id = public.auth_org_id()
    and (
      profile_id = auth.uid()
      or public.auth_has_role('owner','admin','hr_manager')
      or (
        public.auth_has_role('manager')
        and exists (
          select 1 from public.organization_users ou
          where ou.organization_id = device_assignments.organization_id
            and ou.profile_id = device_assignments.profile_id
            and ou.manager_id = auth.uid()
        )
      )
    )
  );

drop policy if exists "device_assignments: self assign" on public.device_assignments;
create policy "device_assignments: self assign"
  on public.device_assignments for insert
  with check (
    organization_id = public.auth_org_id()
    and profile_id = auth.uid()
    and assigned_by = auth.uid()
  );

drop policy if exists "device_assignments: admins manage" on public.device_assignments;
create policy "device_assignments: admins manage"
  on public.device_assignments for all
  using (
    organization_id = public.auth_org_id()
    and public.auth_has_role('owner','admin','hr_manager')
  )
  with check (
    organization_id = public.auth_org_id()
    and public.auth_has_role('owner','admin','hr_manager')
  );

drop policy if exists "device_heartbeats: scoped read" on public.device_heartbeats;
create policy "device_heartbeats: scoped read"
  on public.device_heartbeats for select
  using (
    organization_id = public.auth_org_id()
    and (
      profile_id = auth.uid()
      or public.auth_has_role('owner','admin','hr_manager')
      or (
        public.auth_has_role('manager')
        and exists (
          select 1 from public.organization_users ou
          where ou.organization_id = device_heartbeats.organization_id
            and ou.profile_id = device_heartbeats.profile_id
            and ou.manager_id = auth.uid()
        )
      )
    )
  );

drop policy if exists "device_heartbeats: self insert" on public.device_heartbeats;
create policy "device_heartbeats: self insert"
  on public.device_heartbeats for insert
  with check (
    organization_id = public.auth_org_id()
    and profile_id = auth.uid()
  );

drop policy if exists "activity_sessions: scoped read" on public.activity_sessions;
create policy "activity_sessions: scoped read"
  on public.activity_sessions for select
  using (
    organization_id = public.auth_org_id()
    and (
      profile_id = auth.uid()
      or public.auth_has_role('owner','admin','hr_manager')
      or (
        public.auth_has_role('manager')
        and exists (
          select 1 from public.organization_users ou
          where ou.organization_id = activity_sessions.organization_id
            and ou.profile_id = activity_sessions.profile_id
            and ou.manager_id = auth.uid()
        )
      )
    )
  );
