-- =============================================================================
-- Tasks MVP: internal task assignment and personal/team task tracking
-- -----------------------------------------------------------------------------
-- Multitenant task module. Admin/HR roles can assign broadly, managers can
-- assign to themselves and direct reports, employees can see and update their
-- own tasks through RLS-backed server actions.
-- =============================================================================

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  title varchar(255) not null,
  description text,
  priority varchar(20) not null default 'medium'
    check (priority in ('low','medium','high','urgent')),
  status varchar(20) not null default 'todo'
    check (status in ('todo','in_progress','blocked','done','cancelled')),
  assigned_to uuid not null references public.profiles(id) on delete cascade,
  assigned_by uuid not null references public.profiles(id) on delete restrict,
  due_date date,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (organization_id, assigned_to)
    references public.organization_users(organization_id, profile_id) on delete cascade,
  foreign key (organization_id, assigned_by)
    references public.organization_users(organization_id, profile_id) on delete restrict,
  check (length(trim(title)) > 0)
);

create index if not exists idx_tasks_org_status_due
  on public.tasks(organization_id, status, due_date);
create index if not exists idx_tasks_assigned_to
  on public.tasks(organization_id, assigned_to, status);
create index if not exists idx_tasks_assigned_by
  on public.tasks(organization_id, assigned_by);

drop trigger if exists trg_tasks_updated on public.tasks;
create trigger trg_tasks_updated
before update on public.tasks
for each row execute function public.set_updated_at();

create table if not exists public.task_activity (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  task_id uuid not null references public.tasks(id) on delete cascade,
  actor_id uuid not null references public.profiles(id) on delete restrict,
  event_type varchar(40) not null
    check (event_type in ('created','status_changed','reassigned','commented')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_task_activity_task_created
  on public.task_activity(task_id, created_at desc);

create or replace function public.auth_can_view_task(target_org uuid, target_assigned_to uuid, target_assigned_by uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select target_org = public.auth_org_id()
    and (
      public.auth_has_role('owner','admin','hr_manager')
      or target_assigned_to = auth.uid()
      or target_assigned_by = auth.uid()
      or (
        public.auth_has_role('manager')
        and exists (
          select 1
          from public.organization_users ou
          where ou.organization_id = target_org
            and ou.profile_id = target_assigned_to
            and (ou.manager_id = auth.uid() or ou.profile_id = auth.uid())
        )
      )
    )
$$;

create or replace function public.auth_can_assign_task(target_org uuid, target_assigned_to uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select target_org = public.auth_org_id()
    and (
      public.auth_has_role('owner','admin','hr_manager')
      or (
        public.auth_has_role('manager')
        and exists (
          select 1
          from public.organization_users ou
          where ou.organization_id = target_org
            and ou.profile_id = target_assigned_to
            and (ou.manager_id = auth.uid() or ou.profile_id = auth.uid())
            and ou.employment_status <> 'terminated'
        )
      )
    )
$$;

alter table public.tasks enable row level security;
alter table public.task_activity enable row level security;

drop policy if exists "tasks: scoped read" on public.tasks;
create policy "tasks: scoped read"
  on public.tasks for select
  using (public.auth_can_view_task(organization_id, assigned_to, assigned_by));

drop policy if exists "tasks: managers assign" on public.tasks;
create policy "tasks: managers assign"
  on public.tasks for insert
  with check (
    assigned_by = auth.uid()
    and public.auth_can_assign_task(organization_id, assigned_to)
  );

drop policy if exists "tasks: scoped update" on public.tasks;
create policy "tasks: scoped update"
  on public.tasks for update
  using (public.auth_can_view_task(organization_id, assigned_to, assigned_by))
  with check (public.auth_can_view_task(organization_id, assigned_to, assigned_by));

drop policy if exists "task_activity: scoped read" on public.task_activity;
create policy "task_activity: scoped read"
  on public.task_activity for select
  using (
    exists (
      select 1
      from public.tasks t
      where t.id = task_activity.task_id
        and public.auth_can_view_task(t.organization_id, t.assigned_to, t.assigned_by)
    )
  );

drop policy if exists "task_activity: scoped insert" on public.task_activity;
create policy "task_activity: scoped insert"
  on public.task_activity for insert
  with check (
    organization_id = public.auth_org_id()
    and actor_id = auth.uid()
    and exists (
      select 1
      from public.tasks t
      where t.id = task_activity.task_id
        and public.auth_can_view_task(t.organization_id, t.assigned_to, t.assigned_by)
    )
  );

revoke all on function public.auth_can_view_task(uuid, uuid, uuid) from public;
grant execute on function public.auth_can_view_task(uuid, uuid, uuid) to authenticated;

revoke all on function public.auth_can_assign_task(uuid, uuid) from public;
grant execute on function public.auth_can_assign_task(uuid, uuid) to authenticated;
