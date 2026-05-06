import "server-only"

import { createClient } from "@/lib/supabase/server"
import { requireMembership, type OrgRole } from "@/lib/auth/session"
import { todayISODate } from "@/lib/attendance/queries"
import type { LeaveType } from "@/lib/leave-requests/queries"

// =============================================================================
// Overview aggregates — todos filtrados por organización activa vía RLS.
// Se corren en paralelo con Promise.all desde getOverviewData().
// =============================================================================

export type OverviewKPIs = {
  totalActive: number
  onLeaveRoster: number
  pendingLeaves: number
  presentToday: number
  lateToday: number
  absentToday: number
  onLeaveToday: number
  notMarkedToday: number
  activeNow: number
  avgFocusToday: number | null
  openTasks: number
  overdueTasks: number
  payrollConfigured: number
  payrollMonthlyBase: number
}

export type DepartmentSlice = {
  id: string | null
  name: string
  total: number
  present: number
  late: number
  absent: number
}

export type ActivityDistribution = {
  byState: Record<"active" | "idle" | "on_break" | "offline", number>
  byCategory: Record<string, number>
  focusMinutes: number
  collaborationMinutes: number
  totalSnapshots: number
}

export type PendingLeavePreview = {
  id: string
  profile_id: string
  type: LeaveType
  start_date: string
  end_date: string
  reason: string | null
  profile: { first_name: string | null; last_name: string | null; email: string } | null
}

export type RecentAnnouncementPreview = {
  id: string
  title: string
  priority: "normal" | "high" | "urgent"
  pinned: boolean
  published_at: string
}

export type UpcomingMeetingPreview = {
  id: string
  title: string
  starts_at: string
  ends_at: string
  location: string | null
  external_event_url: string | null
}

export type TaskPreview = {
  id: string
  title: string
  priority: "low" | "medium" | "high" | "urgent"
  status: "todo" | "in_progress" | "blocked" | "done" | "cancelled"
  assigned_to: string
  due_date: string | null
  assignee: { first_name: string | null; last_name: string | null; email: string } | null
}

export type PayrollOverview = {
  configuredEmployees: number
  monthlyBase: number
  fixedBonus: number
  fixedDiscount: number
}

export type OverviewScope = {
  mode: "organization" | "team" | "personal"
  label: string
}

export type RecentHirePreview = {
  profile_id: string
  hire_date: string | null
  job_title: string | null
  department: string
  profile: { first_name: string | null; last_name: string | null; email: string } | null
}

export type OverviewAlert = {
  id: string
  severity: "critical" | "warning" | "info"
  title: string
  detail: string
  href: string
}

export type OverviewData = {
  scope: OverviewScope
  kpis: OverviewKPIs
  byDepartment: DepartmentSlice[]
  activity: ActivityDistribution
  payroll: PayrollOverview
  alerts: OverviewAlert[]
  recentHires: RecentHirePreview[]
  upcomingTasks: TaskPreview[]
  pendingLeaves: PendingLeavePreview[]
  recentAnnouncements: RecentAnnouncementPreview[]
  upcomingMeetings: UpcomingMeetingPreview[]
}

// -----------------------------------------------------------------------------
// Internas
// -----------------------------------------------------------------------------

const FOCUS_CATEGORIES = new Set(["coding", "docs", "design", "finance", "crm"])
const COLLAB_CATEGORIES = new Set(["meeting", "email", "crm", "support"])
// Cada snapshot representa una ventana fija de 5 minutos.
const SNAPSHOT_WINDOW_MINUTES = 5

type OrgUserRow = {
  profile_id: string
  role: OrgRole
  employment_status: string
  manager_id: string | null
  job_title: string | null
  hire_date: string | null
  department: { id: string; name: string } | null
  profile: { first_name: string | null; last_name: string | null; email: string } | null
}

type AttLogRow = {
  profile_id: string
  clock_in: string | null
  status: "present" | "late" | "absent" | "on_leave" | "remote"
}

type SnapshotRow = {
  profile_id: string
  status: "active" | "idle" | "on_break" | "offline"
  focus_score: number | null
  tool_category: string | null
}

// -----------------------------------------------------------------------------
// getOverviewData — una llamada, múltiples queries en paralelo.
// -----------------------------------------------------------------------------
export async function getOverviewData(): Promise<OverviewData> {
  const session = await requireMembership()
  const supabase = await createClient()
  const today = todayISODate()

  const [
    rosterRes,
    logsRes,
    pendingListRes,
    snapshotsRes,
    announcementsRes,
    meetingsRes,
    taskListRes,
    payrollRes,
  ] = await Promise.all([
    supabase
      .from("organization_users")
      .select(
        `
        profile_id, role, employment_status, manager_id, job_title, hire_date,
        department:departments!organization_users_department_id_fkey ( id, name ),
        profile:profiles!organization_users_profile_id_fkey ( first_name, last_name, email )
      `
      )
      .returns<OrgUserRow[]>(),
    supabase
      .from("attendance_logs")
      .select("profile_id, clock_in, status")
      .eq("work_date", today)
      .returns<AttLogRow[]>(),
    supabase
      .from("leave_requests")
      .select(
        `
        id, profile_id, type, start_date, end_date, reason,
        profile:profiles!leave_requests_profile_id_fkey ( first_name, last_name, email )
      `
      )
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .returns<PendingLeavePreview[]>(),
    // Snapshots de hoy (ventana de 24h; RLS limita a la org activa vía helpers).
    supabase
      .from("activity_snapshots")
      .select("profile_id, status, focus_score, tool_category")
      .gte("captured_at", `${today}T00:00:00Z`)
      .lte("captured_at", `${today}T23:59:59Z`)
      .returns<SnapshotRow[]>(),
    supabase
      .from("announcements")
      .select("id, title, priority, pinned, published_at")
      .order("pinned", { ascending: false })
      .order("published_at", { ascending: false })
      .limit(5)
      .returns<RecentAnnouncementPreview[]>(),
    supabase
      .from("meetings")
      .select("id, title, starts_at, ends_at, location, external_event_url")
      .gte("ends_at", new Date().toISOString())
      .order("starts_at", { ascending: true })
      .limit(5)
      .returns<UpcomingMeetingPreview[]>(),
    supabase
      .from("tasks")
      .select(
        `
        id, title, priority, status, assigned_to, due_date,
        assignee:profiles!tasks_assigned_to_fkey ( first_name, last_name, email )
      `
      )
      .not("status", "in", "(done,cancelled)")
      .order("due_date", { ascending: true, nullsFirst: false })
      .returns<TaskPreview[]>(),
    supabase
      .from("employee_compensation")
      .select("profile_id, base_salary_monthly, fixed_bonus, fixed_discount")
      .returns<Array<{ profile_id: string; base_salary_monthly: number; fixed_bonus: number; fixed_discount: number }>>(),
  ])

  if (rosterRes.error) throw new Error(rosterRes.error.message)
  if (logsRes.error) throw new Error(logsRes.error.message)
  if (pendingListRes.error) throw new Error(pendingListRes.error.message)
  if (snapshotsRes.error) throw new Error(snapshotsRes.error.message)
  if (announcementsRes.error) throw new Error(announcementsRes.error.message)
  if (meetingsRes.error) throw new Error(meetingsRes.error.message)
  if (taskListRes.error) throw new Error(taskListRes.error.message)
  if (payrollRes.error) throw new Error(payrollRes.error.message)

  const allRoster = rosterRes.data ?? []
  const scope = getScope(session.role)
  const roster = filterRosterForRole(allRoster, session.userId, session.role)
  const visibleProfileIds = new Set(roster.map((row) => row.profile_id))
  const logs = (logsRes.data ?? []).filter((row) => visibleProfileIds.has(row.profile_id))
  const snapshots = (snapshotsRes.data ?? []).filter((row) => visibleProfileIds.has(row.profile_id))
  const payrollRows = (payrollRes.data ?? []).filter((row) => visibleProfileIds.has(row.profile_id))
  const pendingLeaves = (pendingListRes.data ?? []).filter((row) => visibleProfileIds.has(row.profile_id))
  const openTasks = (taskListRes.data ?? []).filter((row) => visibleProfileIds.has(row.assigned_to))
  const upcomingTasks = openTasks.slice(0, 6)

  const payroll: PayrollOverview = payrollRows.reduce(
    (summary, row) => ({
      configuredEmployees: summary.configuredEmployees + 1,
      monthlyBase: roundMoney(summary.monthlyBase + Number(row.base_salary_monthly ?? 0)),
      fixedBonus: roundMoney(summary.fixedBonus + Number(row.fixed_bonus ?? 0)),
      fixedDiscount: roundMoney(summary.fixedDiscount + Number(row.fixed_discount ?? 0)),
    }),
    { configuredEmployees: 0, monthlyBase: 0, fixedBonus: 0, fixedDiscount: 0 }
  )

  // --- KPIs de roster ---
  const activeRoster = roster.filter((r) => r.employment_status === "active")
  const onLeaveRoster = roster.filter((r) => r.employment_status === "on_leave").length

  // --- Map de log por profile_id ---
  const logByProfile = new Map(logs.map((l) => [l.profile_id, l]))

  let presentToday = 0
  let lateToday = 0
  let onLeaveToday = 0
  let notMarkedToday = 0

  for (const member of activeRoster) {
    const log = logByProfile.get(member.profile_id)
    if (!log || !log.clock_in) {
      if (log?.status === "on_leave") onLeaveToday++
      else notMarkedToday++
      continue
    }
    if (log.status === "late") {
      lateToday++
      presentToday++
    } else if (log.status === "on_leave") {
      onLeaveToday++
    } else {
      presentToday++
    }
  }

  const absentToday = notMarkedToday

  // --- Distribución por departamento (solo activos) ---
  const deptMap = new Map<string, DepartmentSlice>()
  for (const m of activeRoster) {
    const key = m.department?.id ?? "none"
    const name = m.department?.name ?? "Sin departamento"
    const slice = deptMap.get(key) ?? { id: m.department?.id ?? null, name, total: 0, present: 0, late: 0, absent: 0 }
    slice.total++
    const log = logByProfile.get(m.profile_id)
    if (!log || !log.clock_in) slice.absent++
    else if (log.status === "late") { slice.late++; slice.present++ }
    else slice.present++
    deptMap.set(key, slice)
  }
  const byDepartment = Array.from(deptMap.values()).sort((a, b) => b.total - a.total)

  // --- Actividad agregada ---
  const byState = { active: 0, idle: 0, on_break: 0, offline: 0 }
  const byCategory: Record<string, number> = {}
  let focusSum = 0
  let focusCount = 0
  let focusMinutes = 0
  let collaborationMinutes = 0
  for (const s of snapshots) {
    byState[s.status]++
    if (typeof s.focus_score === "number") {
      focusSum += s.focus_score
      focusCount++
    }
    if (s.tool_category) {
      byCategory[s.tool_category] = (byCategory[s.tool_category] ?? 0) + 1
      if (FOCUS_CATEGORIES.has(s.tool_category)) focusMinutes += SNAPSHOT_WINDOW_MINUTES
      if (COLLAB_CATEGORIES.has(s.tool_category)) collaborationMinutes += SNAPSHOT_WINDOW_MINUTES
    }
  }
  const avgFocusToday = focusCount === 0 ? null : Math.round(focusSum / focusCount)

  // Activos "ahora" queda como señal agregada disponible del día hasta que
  // exista un endpoint de presencia en tiempo real.
  const activeNowSet = new Set<string>()
  for (const s of snapshots) {
    if (s.status === "active") activeNowSet.add(s.profile_id)
  }

  const overdueTasks = openTasks.filter((task) => task.due_date != null && task.due_date < today).length

  const kpis: OverviewKPIs = {
    totalActive: activeRoster.length,
    onLeaveRoster,
    pendingLeaves: pendingLeaves.length,
    presentToday,
    lateToday,
    absentToday,
    onLeaveToday,
    notMarkedToday,
    activeNow: activeNowSet.size,
    avgFocusToday,
    openTasks: openTasks.length,
    overdueTasks,
    payrollConfigured: payroll.configuredEmployees,
    payrollMonthlyBase: payroll.monthlyBase,
  }

  const recentHires = activeRoster
    .filter((member) => member.hire_date)
    .sort((a, b) => String(b.hire_date).localeCompare(String(a.hire_date)))
    .slice(0, 5)
    .map<RecentHirePreview>((member) => ({
      profile_id: member.profile_id,
      hire_date: member.hire_date,
      job_title: member.job_title,
      department: member.department?.name ?? "Sin departamento",
      profile: member.profile,
    }))

  const alerts = buildAlerts(kpis, payroll)

  return {
    scope,
    kpis,
    byDepartment,
    activity: {
      byState,
      byCategory,
      focusMinutes,
      collaborationMinutes,
      totalSnapshots: snapshots.length,
    },
    payroll,
    alerts,
    recentHires,
    upcomingTasks,
    pendingLeaves: pendingLeaves.slice(0, 5),
    recentAnnouncements: announcementsRes.data ?? [],
    upcomingMeetings: meetingsRes.data ?? [],
  }
}

function getScope(role: OrgRole): OverviewScope {
  if (role === "manager") {
    return { mode: "team", label: "Vista de equipo directo" }
  }
  if (role === "employee") {
    return { mode: "personal", label: "Vista personal" }
  }
  return { mode: "organization", label: "Vista organizacional" }
}

function filterRosterForRole(rows: OrgUserRow[], userId: string, role: OrgRole): OrgUserRow[] {
  if (role === "manager") {
    return rows.filter((row) => row.profile_id === userId || row.manager_id === userId)
  }
  if (role === "employee") {
    return rows.filter((row) => row.profile_id === userId)
  }
  return rows
}

function buildAlerts(kpis: OverviewKPIs, payroll: PayrollOverview): OverviewAlert[] {
  const alerts: OverviewAlert[] = []
  if (kpis.overdueTasks > 0) {
    alerts.push({
      id: "overdue-tasks",
      severity: "critical",
      title: `${kpis.overdueTasks} tareas vencidas`,
      detail: "Revisar responsables y fechas comprometidas.",
      href: "/tasks",
    })
  }
  if (kpis.absentToday > 0) {
    alerts.push({
      id: "attendance-missing",
      severity: "warning",
      title: `${kpis.absentToday} personas sin marcación`,
      detail: "Validar asistencia, permisos o incidencias del día.",
      href: "/attendance",
    })
  }
  if (kpis.pendingLeaves > 0) {
    alerts.push({
      id: "pending-leaves",
      severity: "warning",
      title: `${kpis.pendingLeaves} solicitudes pendientes`,
      detail: "La cola de aprobaciones requiere decisión.",
      href: "/leave-requests",
    })
  }
  if (payroll.configuredEmployees < kpis.totalActive) {
    alerts.push({
      id: "payroll-incomplete",
      severity: "info",
      title: "Fichas salariales incompletas",
      detail: `${kpis.totalActive - payroll.configuredEmployees} colaboradores activos sin compensación configurada.`,
      href: "/payroll",
    })
  }
  if (kpis.lateToday > 0) {
    alerts.push({
      id: "late-attendance",
      severity: "info",
      title: `${kpis.lateToday} marcaciones tardías`,
      detail: "Monitorear recurrencia antes de escalar.",
      href: "/attendance",
    })
  }
  return alerts.slice(0, 5)
}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}
