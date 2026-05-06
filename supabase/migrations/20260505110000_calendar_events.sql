-- =============================================================================
-- Calendar MVP: internal events and organizational reminders
-- -----------------------------------------------------------------------------
-- Calendar aggregates existing meetings and task deadlines, while this table
-- stores manual internal events. Provider fields are intentionally present for
-- future Google Calendar / Microsoft 365 sync without enabling it yet.
-- =============================================================================

create table if not exists public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  title varchar(255) not null,
  description text,
  event_type varchar(30) not null default 'internal'
    check (event_type in ('internal','organization','reminder','deadline','holiday')),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  all_day boolean not null default false,
  location varchar(255),
  source_provider varchar(20)
    check (source_provider in ('internal','google','microsoft')),
  external_event_id text,
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (length(trim(title)) > 0),
  check (ends_at > starts_at)
);

create index if not exists idx_calendar_events_org_starts
  on public.calendar_events(organization_id, starts_at, ends_at);
create index if not exists idx_calendar_events_org_type
  on public.calendar_events(organization_id, event_type);

drop trigger if exists trg_calendar_events_updated on public.calendar_events;
create trigger trg_calendar_events_updated
before update on public.calendar_events
for each row execute function public.set_updated_at();

alter table public.calendar_events enable row level security;

drop policy if exists "calendar_events: same org read" on public.calendar_events;
create policy "calendar_events: same org read"
  on public.calendar_events for select
  using (organization_id = public.auth_org_id());

drop policy if exists "calendar_events: managers create" on public.calendar_events;
create policy "calendar_events: managers create"
  on public.calendar_events for insert
  with check (
    organization_id = public.auth_org_id()
    and created_by = auth.uid()
    and public.auth_has_role('owner','admin','hr_manager','manager')
  );

drop policy if exists "calendar_events: creator or admins update" on public.calendar_events;
create policy "calendar_events: creator or admins update"
  on public.calendar_events for update
  using (
    organization_id = public.auth_org_id()
    and (
      created_by = auth.uid()
      or public.auth_has_role('owner','admin','hr_manager')
    )
  )
  with check (
    organization_id = public.auth_org_id()
    and (
      created_by = auth.uid()
      or public.auth_has_role('owner','admin','hr_manager')
    )
  );

drop policy if exists "calendar_events: creator or admins delete" on public.calendar_events;
create policy "calendar_events: creator or admins delete"
  on public.calendar_events for delete
  using (
    organization_id = public.auth_org_id()
    and (
      created_by = auth.uid()
      or public.auth_has_role('owner','admin','hr_manager')
    )
  );
