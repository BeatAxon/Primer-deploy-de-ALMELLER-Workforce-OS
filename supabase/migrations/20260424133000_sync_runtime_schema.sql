-- =============================================================================
-- Runtime schema sync for ALMELLER Workforce OS
-- -----------------------------------------------------------------------------
-- Closes drift found between the Next.js runtime contract and the remote
-- Supabase schema:
--   - announcements.priority
--   - attendance break + analytics columns
--   - canonical HR role value: hr_manager
--   - RLS policies that referenced the old hr role value
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Roles: product contract uses hr_manager, not hr.
-- Keep this migration idempotent and migrate existing demo/production rows.
-- -----------------------------------------------------------------------------
alter table public.organization_users
  drop constraint if exists organization_users_role_check;

update public.organization_users
set role = 'hr_manager'
where role = 'hr';

alter table public.organization_users
  add constraint organization_users_role_check
  check (role in ('owner','admin','hr_manager','manager','employee'));

-- -----------------------------------------------------------------------------
-- Announcements
-- -----------------------------------------------------------------------------
alter table public.announcements
  add column if not exists priority varchar(10) not null default 'normal';

do $$
begin
  alter table public.announcements
    drop constraint if exists announcements_priority_check;

  alter table public.announcements
    add constraint announcements_priority_check
    check (priority in ('normal','high','urgent'));
end $$;

create index if not exists idx_announcements_org_priority
  on public.announcements(organization_id, priority);

-- -----------------------------------------------------------------------------
-- Attendance logs
-- -----------------------------------------------------------------------------
alter table public.attendance_logs
  add column if not exists scheduled_start_at timestamptz,
  add column if not exists scheduled_end_at timestamptz,
  add column if not exists break_started_at timestamptz,
  add column if not exists break_minutes integer not null default 0,
  add column if not exists active_minutes integer,
  add column if not exists idle_minutes integer,
  add column if not exists late_minutes integer,
  add column if not exists missing_clock_out boolean;

do $$
begin
  alter table public.attendance_logs
    drop constraint if exists attendance_logs_break_minutes_check;
  alter table public.attendance_logs
    add constraint attendance_logs_break_minutes_check
    check (break_minutes >= 0);

  alter table public.attendance_logs
    drop constraint if exists attendance_logs_active_minutes_check;
  alter table public.attendance_logs
    add constraint attendance_logs_active_minutes_check
    check (active_minutes is null or active_minutes >= 0);

  alter table public.attendance_logs
    drop constraint if exists attendance_logs_idle_minutes_check;
  alter table public.attendance_logs
    add constraint attendance_logs_idle_minutes_check
    check (idle_minutes is null or idle_minutes >= 0);

  alter table public.attendance_logs
    drop constraint if exists attendance_logs_late_minutes_check;
  alter table public.attendance_logs
    add constraint attendance_logs_late_minutes_check
    check (late_minutes is null or late_minutes >= 0);

  alter table public.attendance_logs
    drop constraint if exists attendance_logs_schedule_order_check;
  alter table public.attendance_logs
    add constraint attendance_logs_schedule_order_check
    check (
      scheduled_start_at is null
      or scheduled_end_at is null
      or scheduled_end_at > scheduled_start_at
    );
end $$;

create index if not exists idx_attendance_org_missing_clock_out
  on public.attendance_logs(organization_id, work_date)
  where missing_clock_out is true;

-- -----------------------------------------------------------------------------
-- RLS policies updated to canonical hr_manager role.
-- -----------------------------------------------------------------------------
drop policy if exists "org_users: admin/owner/hr manage" on public.organization_users;
create policy "org_users: admin/owner/hr_manager manage"
  on public.organization_users for all
  using (
    organization_id = public.auth_org_id()
    and public.auth_has_role('owner','admin','hr_manager')
  )
  with check (
    organization_id = public.auth_org_id()
    and public.auth_has_role('owner','admin','hr_manager')
  );

drop policy if exists "departments: admin/hr manage" on public.departments;
create policy "departments: admin/hr_manager manage"
  on public.departments for all
  using (
    organization_id = public.auth_org_id()
    and public.auth_has_role('owner','admin','hr_manager')
  )
  with check (
    organization_id = public.auth_org_id()
    and public.auth_has_role('owner','admin','hr_manager')
  );

drop policy if exists "attendance: managers read org" on public.attendance_logs;
create policy "attendance: managers read org"
  on public.attendance_logs for select
  using (
    organization_id = public.auth_org_id()
    and public.auth_has_role('owner','admin','hr_manager','manager')
  );

drop policy if exists "attendance: hr/admin update" on public.attendance_logs;
create policy "attendance: hr_manager/admin update"
  on public.attendance_logs for update
  using (
    organization_id = public.auth_org_id()
    and public.auth_has_role('owner','admin','hr_manager')
  );

drop policy if exists "leave: managers read org" on public.leave_requests;
create policy "leave: managers read org"
  on public.leave_requests for select
  using (
    organization_id = public.auth_org_id()
    and public.auth_has_role('owner','admin','hr_manager','manager')
  );

drop policy if exists "leave: approvers update" on public.leave_requests;
create policy "leave: approvers update"
  on public.leave_requests for update
  using (
    organization_id = public.auth_org_id()
    and public.auth_has_role('owner','admin','hr_manager','manager')
  )
  with check (organization_id = public.auth_org_id());

drop policy if exists "announcements: authors publish" on public.announcements;
create policy "announcements: authors publish"
  on public.announcements for insert
  with check (
    organization_id = public.auth_org_id()
    and author_id = auth.uid()
    and public.auth_has_role('owner','admin','hr_manager','manager')
  );

drop policy if exists "announcements: admin updates" on public.announcements;
create policy "announcements: admin updates"
  on public.announcements for update
  using (
    organization_id = public.auth_org_id()
    and public.auth_has_role('owner','admin','hr_manager')
  );

drop policy if exists "activity: managers read org" on public.activity_snapshots;
create policy "activity: managers read org"
  on public.activity_snapshots for select
  using (
    organization_id = public.auth_org_id()
    and public.auth_has_role('owner','admin','hr_manager','manager')
  );
