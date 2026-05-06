import "server-only"

import { hasPermission } from "@/lib/access/enforce"
import { requireMembership, type OrgRole } from "@/lib/auth/session"
import { createClient } from "@/lib/supabase/server"
import type { ActivityStatus, DevicePlatform, ToolCategory } from "@/lib/supabase/database.types"

export type DeviceRow = {
  assignmentId: string
  deviceId: string
  profileId: string
  employeeName: string
  email: string
  displayName: string
  platform: DevicePlatform
  agentVersion: string | null
  status: ActivityStatus
  lastSeenAt: string | null
  assignedAt: string
  activeSeconds: number
  idleSeconds: number
  focusSeconds: number
  collaborationSeconds: number
  heartbeatCount: number
  topCategory: ToolCategory | null
}

export type DevicesData = {
  rows: DeviceRow[]
  scope: "organization" | "team" | "personal"
  totals: {
    devices: number
    online: number
    active: number
    idle: number
    offline: number
    activeSeconds: number
    idleSeconds: number
    focusSeconds: number
    collaborationSeconds: number
  }
}

type AssignmentRow = {
  id: string
  profile_id: string
  assigned_at: string
  profile: { email: string; first_name: string | null; last_name: string | null } | null
  device: {
    id: string
    display_name: string
    platform: DevicePlatform
    agent_version: string | null
    status: ActivityStatus
    last_seen_at: string | null
  } | null
}

type HeartbeatRow = {
  device_id: string
  tool_category: ToolCategory | null
  active_seconds: number
  idle_seconds: number
  focus_seconds: number
  collaboration_seconds: number
}

export async function getDevicesData(): Promise<DevicesData> {
  const session = await requireMembership()
  const canReadTeam = await hasPermission(session, "activity.team_read")
  const supabase = await createClient()
  const today = new Date().toISOString().slice(0, 10)

  let assignmentsQuery = supabase
    .from("device_assignments")
    .select(`
      id,
      profile_id,
      assigned_at,
      profile:profiles!device_assignments_profile_id_fkey(email, first_name, last_name),
      device:devices(id, display_name, platform, agent_version, status, last_seen_at)
    `)
    .eq("organization_id", session.organizationId)
    .is("revoked_at", null)

  if (session.role === "employee" || !canReadTeam) {
    assignmentsQuery = assignmentsQuery.eq("profile_id", session.userId)
  }

  const [assignmentsRes, heartbeatsRes] = await Promise.all([
    assignmentsQuery.order("assigned_at", { ascending: false }).returns<AssignmentRow[]>(),
    supabase
      .from("device_heartbeats")
      .select("device_id, tool_category, active_seconds, idle_seconds, focus_seconds, collaboration_seconds")
      .gte("captured_at", `${today}T00:00:00Z`)
      .lte("captured_at", `${today}T23:59:59Z`)
      .returns<HeartbeatRow[]>(),
  ])

  if (assignmentsRes.error) throw new Error(assignmentsRes.error.message)
  if (heartbeatsRes.error) throw new Error(heartbeatsRes.error.message)

  const rollup = new Map<string, {
    activeSeconds: number
    idleSeconds: number
    focusSeconds: number
    collaborationSeconds: number
    heartbeatCount: number
    categories: Map<ToolCategory, number>
  }>()

  for (const heartbeat of heartbeatsRes.data ?? []) {
    const current = rollup.get(heartbeat.device_id) ?? {
      activeSeconds: 0,
      idleSeconds: 0,
      focusSeconds: 0,
      collaborationSeconds: 0,
      heartbeatCount: 0,
      categories: new Map<ToolCategory, number>(),
    }
    current.activeSeconds += heartbeat.active_seconds
    current.idleSeconds += heartbeat.idle_seconds
    current.focusSeconds += heartbeat.focus_seconds
    current.collaborationSeconds += heartbeat.collaboration_seconds
    current.heartbeatCount += 1
    if (heartbeat.tool_category) {
      current.categories.set(heartbeat.tool_category, (current.categories.get(heartbeat.tool_category) ?? 0) + 1)
    }
    rollup.set(heartbeat.device_id, current)
  }

  const rows = (assignmentsRes.data ?? [])
    .filter((row) => row.device)
    .filter((row) => visibleForRole(row.profile_id, session.userId, session.role, canReadTeam))
    .map((row): DeviceRow => {
      const device = row.device!
      const profile = row.profile
      const stats = rollup.get(device.id)
      const topCategory = stats
        ? Array.from(stats.categories.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
        : null
      return {
        assignmentId: row.id,
        deviceId: device.id,
        profileId: row.profile_id,
        employeeName: `${profile?.first_name ?? ""} ${profile?.last_name ?? ""}`.trim() || profile?.email || row.profile_id,
        email: profile?.email ?? "",
        displayName: device.display_name,
        platform: device.platform,
        agentVersion: device.agent_version,
        status: device.status,
        lastSeenAt: device.last_seen_at,
        assignedAt: row.assigned_at,
        activeSeconds: stats?.activeSeconds ?? 0,
        idleSeconds: stats?.idleSeconds ?? 0,
        focusSeconds: stats?.focusSeconds ?? 0,
        collaborationSeconds: stats?.collaborationSeconds ?? 0,
        heartbeatCount: stats?.heartbeatCount ?? 0,
        topCategory,
      }
    })

  return {
    rows,
    scope: getScope(session.role, canReadTeam),
    totals: {
      devices: rows.length,
      online: rows.filter((row) => row.status !== "offline").length,
      active: rows.filter((row) => row.status === "active").length,
      idle: rows.filter((row) => row.status === "idle").length,
      offline: rows.filter((row) => row.status === "offline").length,
      activeSeconds: rows.reduce((sum, row) => sum + row.activeSeconds, 0),
      idleSeconds: rows.reduce((sum, row) => sum + row.idleSeconds, 0),
      focusSeconds: rows.reduce((sum, row) => sum + row.focusSeconds, 0),
      collaborationSeconds: rows.reduce((sum, row) => sum + row.collaborationSeconds, 0),
    },
  }
}

function visibleForRole(profileId: string, userId: string, role: OrgRole, canReadTeam: boolean) {
  if (role === "employee" || !canReadTeam) return profileId === userId
  return true
}

function getScope(role: OrgRole, canReadTeam: boolean): DevicesData["scope"] {
  if (role === "employee" || !canReadTeam) return "personal"
  if (role === "manager") return "team"
  return "organization"
}

