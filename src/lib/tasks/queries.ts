import "server-only"

import { requireMembership, type OrgRole } from "@/lib/auth/session"
import { createClient } from "@/lib/supabase/server"
import type { TaskPriority, TaskStatus } from "@/lib/supabase/database.types"

export type { TaskPriority, TaskStatus }

export type TaskFilters = {
  assignedTo?: string | "all" | "me"
  status?: TaskStatus | "all"
  priority?: TaskPriority | "all"
  due?: "all" | "overdue" | "today" | "week" | "none"
}

export type TaskProfile = {
  first_name: string | null
  last_name: string | null
  email: string
}

export type TaskRow = {
  id: string
  organization_id: string
  title: string
  description: string | null
  priority: TaskPriority
  status: TaskStatus
  assigned_to: string
  assigned_by: string
  due_date: string | null
  completed_at: string | null
  created_at: string
  updated_at: string
  assignee: TaskProfile | null
  assigner: TaskProfile | null
}

export type AssignableUser = {
  profile_id: string
  name: string
  email: string
  role: OrgRole
  job_title: string | null
}

export type TaskSummary = {
  total: number
  mine: number
  open: number
  overdue: number
  done: number
}

export function canCreateTasks(role: OrgRole): boolean {
  return ["owner", "admin", "hr_manager", "manager"].includes(role)
}

export async function listTasks(filters: TaskFilters = {}): Promise<{
  rows: TaskRow[]
  summary: TaskSummary
  assignableUsers: AssignableUser[]
  canCreate: boolean
  currentUserId: string
  role: OrgRole
}> {
  const session = await requireMembership()
  const supabase = await createClient()

  let query = supabase
    .from("tasks")
    .select(
      `
      id, organization_id, title, description, priority, status,
      assigned_to, assigned_by, due_date, completed_at, created_at, updated_at,
      assignee:profiles!tasks_assigned_to_fkey ( first_name, last_name, email ),
      assigner:profiles!tasks_assigned_by_fkey ( first_name, last_name, email )
    `
    )
    .eq("organization_id", session.organizationId)
    .order("created_at", { ascending: false })

  if (filters.assignedTo === "me") query = query.eq("assigned_to", session.userId)
  else if (filters.assignedTo && filters.assignedTo !== "all") {
    query = query.eq("assigned_to", filters.assignedTo)
  }
  if (filters.status && filters.status !== "all") query = query.eq("status", filters.status)
  if (filters.priority && filters.priority !== "all") query = query.eq("priority", filters.priority)

  const today = new Date().toISOString().slice(0, 10)
  if (filters.due === "overdue") query = query.lt("due_date", today).not("status", "in", "(done,cancelled)")
  if (filters.due === "today") query = query.eq("due_date", today)
  if (filters.due === "week") {
    const week = new Date()
    week.setDate(week.getDate() + 7)
    query = query.gte("due_date", today).lte("due_date", week.toISOString().slice(0, 10))
  }
  if (filters.due === "none") query = query.is("due_date", null)

  const [tasksResult, assignableUsers] = await Promise.all([
    query.returns<TaskRow[]>(),
    listAssignableUsers(),
  ])

  if (tasksResult.error) throw new Error(tasksResult.error.message)

  const rows = tasksResult.data ?? []
  return {
    rows,
    summary: summarizeTasks(rows, session.userId),
    assignableUsers,
    canCreate: canCreateTasks(session.role),
    currentUserId: session.userId,
    role: session.role,
  }
}

export async function listAssignableUsers(): Promise<AssignableUser[]> {
  const session = await requireMembership()
  const supabase = await createClient()
  type MemberRow = {
    profile_id: string
    role: OrgRole
    job_title: string | null
    manager_id: string | null
    employment_status: string
    profile: TaskProfile
  }

  const { data, error } = await supabase
    .from("organization_users")
    .select(
      `
      profile_id, role, job_title, manager_id, employment_status,
      profile:profiles!organization_users_profile_id_fkey ( first_name, last_name, email )
    `
    )
    .eq("organization_id", session.organizationId)
    .neq("employment_status", "terminated")
    .order("created_at", { ascending: true })
    .returns<MemberRow[]>()
  if (error) throw new Error(error.message)

  let rows = data ?? []
  if (session.role === "manager") {
    rows = rows.filter((row) => row.profile_id === session.userId || row.manager_id === session.userId)
  } else if (!canCreateTasks(session.role)) {
    rows = rows.filter((row) => row.profile_id === session.userId)
  }

  return rows.map((row) => ({
    profile_id: row.profile_id,
    name: profileName(row.profile),
    email: row.profile.email,
    role: row.role,
    job_title: row.job_title,
  }))
}

export function profileName(profile: TaskProfile | null): string {
  if (!profile) return "Usuario"
  return `${profile.first_name ?? ""} ${profile.last_name ?? ""}`.trim() || profile.email
}

function summarizeTasks(rows: TaskRow[], currentUserId: string): TaskSummary {
  const today = new Date().toISOString().slice(0, 10)
  return rows.reduce<TaskSummary>(
    (summary, task) => ({
      total: summary.total + 1,
      mine: summary.mine + (task.assigned_to === currentUserId ? 1 : 0),
      open: summary.open + (task.status !== "done" && task.status !== "cancelled" ? 1 : 0),
      overdue:
        summary.overdue +
        (task.due_date && task.due_date < today && task.status !== "done" && task.status !== "cancelled" ? 1 : 0),
      done: summary.done + (task.status === "done" ? 1 : 0),
    }),
    { total: 0, mine: 0, open: 0, overdue: 0, done: 0 }
  )
}
