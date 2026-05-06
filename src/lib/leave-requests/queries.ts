import "server-only"

import { createClient } from "@/lib/supabase/server"
import { requireMembership, type OrgRole } from "@/lib/auth/session"

export type LeaveType = "vacation" | "sick" | "personal" | "remote" | "unpaid" | "other"
export type LeaveStatus = "pending" | "approved" | "rejected" | "cancelled"

export type LeaveRequest = {
  id: string
  organization_id: string
  profile_id: string
  type: LeaveType
  start_date: string
  end_date: string
  status: LeaveStatus
  approver_id: string | null
  reason: string | null
  decision_note: string | null
  decided_at: string | null
  created_at: string
}

export type LeaveWithProfile = LeaveRequest & {
  profile: { first_name: string | null; last_name: string | null; email: string } | null
  approver: { first_name: string | null; last_name: string | null } | null
}

const APPROVER_ROLES: OrgRole[] = ["owner", "admin", "hr_manager", "manager"]
export function canApprove(role: OrgRole | null): boolean {
  return !!role && APPROVER_ROLES.includes(role)
}

const SELECT_WITH_PROFILE = `
  id, organization_id, profile_id, type, start_date, end_date, status,
  approver_id, reason, decision_note, decided_at, created_at,
  profile:profiles!leave_requests_profile_id_fkey ( first_name, last_name, email ),
  approver:profiles!leave_requests_approver_id_fkey ( first_name, last_name )
`

// -----------------------------------------------------------------------------
// listMyRequests — solicitudes del usuario actual (RLS: self read).
// -----------------------------------------------------------------------------
export async function listMyRequests(): Promise<LeaveWithProfile[]> {
  const session = await requireMembership()
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("leave_requests")
    .select(SELECT_WITH_PROFILE)
    .eq("profile_id", session.userId)
    .order("created_at", { ascending: false })
    .returns<LeaveWithProfile[]>()
  if (error) throw new Error(error.message)
  return data ?? []
}

// -----------------------------------------------------------------------------
// listTeamRequests — solicitudes de la org. RLS solo permite leer a
// owner/admin/hr_manager/manager vía "leave: managers read org". El resto obtendrá [].
// -----------------------------------------------------------------------------
export type TeamFilters = {
  status?: LeaveStatus | "all"
  type?: LeaveType | "all"
  from?: string
  to?: string
}

export async function listTeamRequests(
  filters: TeamFilters = {}
): Promise<LeaveWithProfile[]> {
  await requireMembership()
  const supabase = await createClient()

  let query = supabase
    .from("leave_requests")
    .select(SELECT_WITH_PROFILE)
    .order("created_at", { ascending: false })

  if (filters.status && filters.status !== "all") query = query.eq("status", filters.status)
  if (filters.type && filters.type !== "all") query = query.eq("type", filters.type)
  if (filters.from) query = query.gte("end_date", filters.from)
  if (filters.to) query = query.lte("start_date", filters.to)

  const { data, error } = await query.returns<LeaveWithProfile[]>()
  if (error) throw new Error(error.message)
  return data ?? []
}

export function countByStatus(rows: LeaveWithProfile[]) {
  const acc = { pending: 0, approved: 0, rejected: 0, cancelled: 0 }
  for (const r of rows) acc[r.status]++
  return acc
}
