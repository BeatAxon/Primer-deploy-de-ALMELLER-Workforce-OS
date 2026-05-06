-- =============================================================================
-- Non-invasive workforce activity control
-- -----------------------------------------------------------------------------
-- Presence and work analytics only. No keylogging, screenshots, URLs, window
-- titles, private content, hidden capture or invasive monitoring.
-- =============================================================================

alter table public.activity_snapshots
  drop constraint if exists activity_snapshots_status_check;

alter table public.activity_snapshots
  drop constraint if exists activity_snapshots_tool_category_check;

update public.activity_snapshots
set
  status = case
    when status = 'meeting' then 'active'
    when status = 'paused' then 'on_break'
    else status
  end,
  tool_category = case
    when tool_category = 'development' then 'coding'
    when tool_category = 'productivity' then 'docs'
    when tool_category = 'communication' then 'email'
    when tool_category = 'browsing' then 'docs'
    else tool_category
  end;

alter table public.activity_snapshots
  add constraint activity_snapshots_status_check
  check (status in ('active','idle','on_break','offline'));

alter table public.activity_snapshots
  add constraint activity_snapshots_tool_category_check
  check (
    tool_category is null
    or tool_category in ('coding','docs','meeting','email','crm','design','support','finance','generic','offline')
  );

alter table public.activity_snapshots
  add column if not exists source_client varchar(40) not null default 'web'
    check (source_client in ('web','desktop_companion','mobile','integration')),
  add column if not exists captured_by_agent_version varchar(80),
  add column if not exists consent_version varchar(40) not null default '2026-05-non-invasive-v1',
  add column if not exists window_minutes smallint not null default 5
    check (window_minutes > 0 and window_minutes <= 30);

create index if not exists idx_activity_org_status_time
  on public.activity_snapshots(organization_id, status, captured_at desc);

create table if not exists public.activity_consents (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  consented boolean not null default false,
  consent_version varchar(40) not null default '2026-05-non-invasive-v1',
  consented_at timestamptz,
  revoked_at timestamptz,
  disclosure text not null default 'ALMELLER records only explicit presence status, aggregated focus/collaboration time, and broad tool categories. It never records keystrokes, screenshots, URLs, window titles, private content, or hidden monitoring.',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (organization_id, profile_id),
  foreign key (organization_id, profile_id)
    references public.organization_users(organization_id, profile_id) on delete cascade
);

drop trigger if exists trg_activity_consents_updated on public.activity_consents;
create trigger trg_activity_consents_updated
before update on public.activity_consents
for each row execute function public.set_updated_at();

alter table public.activity_consents enable row level security;

drop policy if exists "activity_consents: self or hr read" on public.activity_consents;
create policy "activity_consents: self or hr read"
  on public.activity_consents for select
  using (
    organization_id = public.auth_org_id()
    and (
      profile_id = auth.uid()
      or public.auth_has_role('owner','admin','hr_manager','manager')
    )
  );

drop policy if exists "activity_consents: self upsert" on public.activity_consents;
create policy "activity_consents: self upsert"
  on public.activity_consents for insert
  with check (
    organization_id = public.auth_org_id()
    and profile_id = auth.uid()
  );

drop policy if exists "activity_consents: self update" on public.activity_consents;
create policy "activity_consents: self update"
  on public.activity_consents for update
  using (
    organization_id = public.auth_org_id()
    and profile_id = auth.uid()
  )
  with check (
    organization_id = public.auth_org_id()
    and profile_id = auth.uid()
  );

drop policy if exists "activity: managers read org" on public.activity_snapshots;
create policy "activity: managers read org"
  on public.activity_snapshots for select
  using (
    organization_id = public.auth_org_id()
    and public.auth_has_role('owner','admin','hr_manager','manager')
  );
