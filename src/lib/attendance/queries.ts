import "server-only"

import { createClient } from "@/lib/supabase/server"
import { requireMembership, type OrgRole } from "@/lib/auth/session"
import {
  buildAttendanceAlerts,
  calculateAttendanceMetrics,
  summarizeWeeklyAttendance,
} from "./domain.ts"

export type AttendanceStatus = "present" | "late" | "absent" | "on_leave" | "remote"

export type AttendanceLog = {
  id: string
  organization_id: string
  profile_id: string
  work_date: string
  scheduled_start_at: string | null
  scheduled_end_at: string | null
  clock_in: string | null
  clock_out: string | null
  break_started_at: string | null
  break_minutes: number
  status: AttendanceStatus
  total_hours: number | null
  active_minutes: number | null
  idle_minutes: number | null
  late_minutes: number | null
  missing_clock_out: boolean | null
  source: string
}

export type TodayState = "none" | "clocked_in" | "on_break" | "clocked_out"

export function deriveState(log: AttendanceLog | null): TodayState {
  if (!log || !log.clock_in) return "none"
  if (log.clock_out) return "clocked_out"
  if (log.break_started_at) return "on_break"
  return "clocked_in"
}

export function todayISODate(): string {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

const MANAGER_ROLES: OrgRole[] = ["owner", "admin", "hr_manager", "manager"]
export function canViewTeam(role: OrgRole | null): boolean {
  return !!role && MANAGER_ROLES.includes(role)
}

// -----------------------------------------------------------------------------
// getTodayLog — log del usuario actual para hoy, o null si aún no ha marcado.
// -----------------------------------------------------------------------------
export async function getTodayLog(): Promise<AttendanceLog | null> {
  const session = await requireMembership()
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("attendance_logs")
    .select("*")
    .eq("profile_id", session.userId)
    .eq("work_date", todayISODate())
    .maybeSingle<AttendanceLog>()
  if (error) throw new Error(error.message)
  return data
}

// -----------------------------------------------------------------------------
// listMyHistory — últimos N días del usuario actual (orden desc).
// -----------------------------------------------------------------------------
export async function listMyHistory(days = 14): Promise<AttendanceLog[]> {
  const session = await requireMembership()
  const supabase = await createClient()
  const since = new Date()
  since.setDate(since.getDate() - days)
  const sinceISO = since.toISOString().slice(0, 10)

  const { data, error } = await supabase
    .from("attendance_logs")
    .select("*")
    .eq("profile_id", session.userId)
    .gte("work_date", sinceISO)
    .order("work_date", { ascending: false })
    .returns<AttendanceLog[]>()
  if (error) throw new Error(error.message)
  return data ?? []
}

// -----------------------------------------------------------------------------
// Team view — solo para owner/admin/hr_manager/manager (RLS también filtra por rol).
// Devuelve roster completo + el log de la fecha solicitada si existe.
// -----------------------------------------------------------------------------
export type TeamFilters = {
  date?: string // YYYY-MM-DD
  q?: string
  department?: string
  employeeId?: string
  status?: AttendanceStatus | "absent_today" | "all"
}

export type TeamRow = {
  profile_id: string
  first_name: string | null
  last_name: string | null
  email: string
  role: OrgRole
  job_title: string | null
  department: string | null
  log: AttendanceLog | null
}

export async function listTeamAttendance(filters: TeamFilters = {}): Promise<{
  rows: TeamRow[]
  date: string
}> {
  const session = await requireMembership()
  if (!canViewTeam(session.role)) {
    throw new Error("No tienes permisos para ver la asistencia del equipo.")
  }
  const supabase = await createClient()
  const date = filters.date ?? todayISODate()

  // 1) roster activo de la org
  type MemberRow = {
    profile_id: string
    role: OrgRole
    job_title: string | null
    manager_id: string | null
    employment_status: string
    department: { name: string } | null
    profile: {
      first_name: string | null
      last_name: string | null
      email: string
    }
  }
  const { data: members, error: mErr } = await supabase
    .from("organization_users")
    .select(
      `
      profile_id, role, job_title, manager_id, employment_status,
      department:departments!organization_users_department_id_fkey ( name ),
      profile:profiles!organization_users_profile_id_fkey ( first_name, last_name, email )
    `
    )
    .neq("employment_status", "terminated")
    .eq("organization_id", session.organizationId)
    .returns<MemberRow[]>()
  if (mErr) throw new Error(mErr.message)

  let filteredMembers = members ?? []
  if (session.role === "manager") {
    filteredMembers = filteredMembers.filter(
      (member) => member.profile_id === session.userId || member.manager_id === session.userId
    )
  }

  // 2) logs del día
  const { data: logs, error: lErr } = await supabase
    .from("attendance_logs")
    .select("*")
    .eq("organization_id", session.organizationId)
    .eq("work_date", date)
    .returns<AttendanceLog[]>()
  if (lErr) throw new Error(lErr.message)

  const logByProfile = new Map(logs?.map((l) => [l.profile_id, l]) ?? [])

  let rows: TeamRow[] = filteredMembers.map((m) => ({
    profile_id: m.profile_id,
    first_name: m.profile.first_name,
    last_name: m.profile.last_name,
    email: m.profile.email,
    role: m.role,
    job_title: m.job_title,
    department: m.department?.name ?? null,
    log: logByProfile.get(m.profile_id) ?? null,
  }))

  // filtros
  const q = filters.q?.trim().toLowerCase()
  if (q) {
    rows = rows.filter((r) => {
      const name = `${r.first_name ?? ""} ${r.last_name ?? ""}`.toLowerCase()
      return (
        name.includes(q) ||
        r.email.toLowerCase().includes(q) ||
        (r.job_title ?? "").toLowerCase().includes(q)
      )
    })
  }

  if (filters.department && filters.department !== "all") {
    rows = rows.filter((row) => row.department === filters.department)
  }

  if (filters.employeeId && filters.employeeId !== "all") {
    rows = rows.filter((row) => row.profile_id === filters.employeeId)
  }

  if (filters.status && filters.status !== "all") {
    if (filters.status === "absent_today") {
      rows = rows.filter((r) => !r.log || !r.log.clock_in)
    } else {
      rows = rows.filter((r) => r.log?.status === filters.status)
    }
  }

  return { rows, date }
}

// -----------------------------------------------------------------------------
// Summary del equipo para el día: total, presentes, ausentes, atrasos.
// -----------------------------------------------------------------------------
export type TeamSummary = {
  total: number
  present: number
  late: number
  absent: number
  onLeave: number
}

export function summarizeTeam(rows: TeamRow[]): TeamSummary {
  let present = 0, late = 0, absent = 0, onLeave = 0
  for (const r of rows) {
    if (!r.log || !r.log.clock_in) {
      if (r.log?.status === "on_leave") onLeave++
      else absent++
    } else if (r.log.status === "late") { late++; present++ }
    else if (r.log.status === "on_leave") onLeave++
    else present++
  }
  return { total: rows.length, present, late, absent, onLeave }
}

// -----------------------------------------------------------------------------
// Cálculo de horas trabajadas para UI/actions.
// -----------------------------------------------------------------------------
export function computeWorkedMinutes(log: AttendanceLog, nowISO: string = new Date().toISOString()): number {
  if (!log.clock_in) return 0
  const start = new Date(log.clock_in).getTime()
  const end = log.clock_out ? new Date(log.clock_out).getTime() : new Date(nowISO).getTime()
  const total = Math.max(0, Math.floor((end - start) / 60000))

  // descontar break_minutes + pausa activa (si corresponde y no está cerrada)
  let breakMin = log.break_minutes
  if (log.break_started_at && !log.clock_out) {
    breakMin += Math.max(
      0,
      Math.floor((Date.now() - new Date(log.break_started_at).getTime()) / 60000)
    )
  }
  return Math.max(0, total - breakMin)
}

export function computeAttendanceSnapshot(log: AttendanceLog | null) {
  if (!log) {
    return {
      workedMinutes: 0,
      activeMinutes: 0,
      inactiveMinutes: 0,
      lateMinutes: 0,
    }
  }

  const metrics = calculateAttendanceMetrics({
    clockIn: log.clock_in,
    clockOut: log.clock_out,
    breakMinutes: log.break_minutes,
    scheduledStartAt: log.scheduled_start_at,
  })

  return {
    workedMinutes: log.total_hours != null ? Math.round(log.total_hours * 60) : metrics.workedMinutes,
    activeMinutes: log.active_minutes ?? metrics.activeMinutes,
    inactiveMinutes: log.idle_minutes ?? metrics.inactiveMinutes,
    lateMinutes: log.late_minutes ?? metrics.lateMinutes,
  }
}

export async function listAttendanceDepartments(): Promise<string[]> {
  const session = await requireMembership()
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("departments")
    .select("name")
    .eq("organization_id", session.organizationId)
    .order("name", { ascending: true })
    .returns<Array<{ name: string }>>()
  if (error) throw new Error(error.message)
  return (data ?? []).map((entry) => entry.name)
}

export async function getEmployeeAttendanceDetail(profileId: string, days = 21) {
  const session = await requireMembership()
  if (
    session.role === "employee" &&
    session.userId !== profileId
  ) {
    throw new Error("No tienes permisos para ver la asistencia de este colaborador.")
  }

  const supabase = await createClient()
  const since = new Date()
  since.setDate(since.getDate() - days)
  const sinceISO = since.toISOString().slice(0, 10)

  type EmployeeRow = {
    profile_id: string
    role: OrgRole
    job_title: string | null
    manager_id: string | null
    department: { name: string } | null
    profile: {
      first_name: string | null
      last_name: string | null
      email: string
    }
  }

  const { data: employee, error: eErr } = await supabase
    .from("organization_users")
    .select(
      `
      profile_id, role, job_title, manager_id,
      department:departments!organization_users_department_id_fkey ( name ),
      profile:profiles!organization_users_profile_id_fkey ( first_name, last_name, email )
    `
    )
    .eq("organization_id", session.organizationId)
    .eq("profile_id", profileId)
    .maybeSingle<EmployeeRow>()
  if (eErr) throw new Error(eErr.message)
  if (!employee) return null

  if (
    session.role === "manager" &&
    employee.profile_id !== session.userId &&
    employee.manager_id !== session.userId
  ) {
    throw new Error("No tienes permisos para ver la asistencia de este colaborador.")
  }

  const { data: logs, error: lErr } = await supabase
    .from("attendance_logs")
    .select("*")
    .eq("profile_id", profileId)
    .gte("work_date", sinceISO)
    .order("work_date", { ascending: false })
    .returns<AttendanceLog[]>()
  if (lErr) throw new Error(lErr.message)

  const weeklySummary = summarizeWeeklyAttendance(
    (logs ?? []).slice(0, 5).reverse().map((log) => ({
      date: log.work_date,
      workedMinutes: computeAttendanceSnapshot(log).workedMinutes,
      status: log.status,
    }))
  )

  return {
    employee,
    logs: logs ?? [],
    weeklySummary,
  }
}

export function buildTeamAlerts(rows: TeamRow[]) {
  return buildAttendanceAlerts(
    rows.map((row) => {
      const snapshot = computeAttendanceSnapshot(row.log)
      return {
        profileId: row.profile_id,
        employeeName: `${row.first_name ?? ""} ${row.last_name ?? ""}`.trim() || row.email,
        department: row.department,
        hasClockIn: Boolean(row.log?.clock_in),
        hasClockOut: Boolean(row.log?.clock_out),
        lateMinutes: snapshot.lateMinutes,
      }
    })
  )
}
