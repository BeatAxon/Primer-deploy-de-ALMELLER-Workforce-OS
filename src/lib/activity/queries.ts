import "server-only"

import { createClient } from "@/lib/supabase/server"
import { requireMembership, type OrgRole } from "@/lib/auth/session"
import type { ActivityStatus, ToolCategory } from "@/lib/supabase/database.types"

export const ACTIVITY_CONSENT_VERSION = "2026-05-non-invasive-v1"
export const ACTIVITY_WINDOW_MINUTES = 5

export const ACTIVITY_DISCLOSURE =
  "ALMELLER registra únicamente estado de presencia explícito, tiempo agregado de foco/colaboración y categorías amplias de herramienta. Nunca registra teclas, capturas de pantalla, URLs, títulos de ventana, contenido privado ni monitoreo oculto."

export type ActivitySourceClient = "web" | "desktop_companion" | "mobile" | "integration"

export type ActivityRow = {
  id: string
  profile_id: string
  captured_at: string
  status: ActivityStatus
  focus_score: number | null
  tool_category: ToolCategory | null
  source_client: ActivitySourceClient
  captured_by_agent_version: string | null
  consent_version: string
  window_minutes: number
  profile: { first_name: string | null; last_name: string | null; email: string } | null
}

export type ActivityPerson = {
  profileId: string
  name: string
  email: string
  latestStatus: ActivityStatus
  latestAt: string
  activeMinutes: number
  idleMinutes: number
  breakMinutes: number
  focusMinutes: number
  collaborationMinutes: number
  avgFocus: number | null
  topCategory: ToolCategory | null
  snapshots: number
  consented: boolean
}

export type ActivityTimelineItem = {
  id: string
  profileId: string
  name: string
  capturedAt: string
  status: ActivityStatus
  category: ToolCategory | null
  sourceClient: ActivitySourceClient
}

export type ActivityData = {
  rows: ActivityPerson[]
  timeline: ActivityTimelineItem[]
  consent: {
    consented: boolean
    consentedAt: string | null
    revokedAt: string | null
    disclosure: string
    version: string
  }
  scope: "organization" | "team" | "personal"
  totals: {
    snapshots: number
    peopleWithSignal: number
    activeNow: number
    activeMinutes: number
    idleMinutes: number
    breakMinutes: number
    focusMinutes: number
    collaborationMinutes: number
    avgFocus: number | null
    byStatus: Record<ActivityStatus, number>
    byCategory: Record<string, number>
  }
}

type OrgUserRow = {
  profile_id: string
  manager_id: string | null
  profile: { first_name: string | null; last_name: string | null; email: string } | null
}

type ConsentRow = {
  profile_id: string
  consented: boolean
  consented_at: string | null
  revoked_at: string | null
  disclosure: string
  consent_version: string
}

const collaborationCategories = new Set<ToolCategory>(["meeting", "email", "crm", "support"])
const focusCategories = new Set<ToolCategory>(["coding", "docs", "design", "finance", "crm"])

export async function getActivityData(): Promise<ActivityData> {
  const session = await requireMembership()
  const supabase = await createClient()
  const today = new Date().toISOString().slice(0, 10)

  const [rosterRes, snapshotsRes, consentsRes, myConsentRes] = await Promise.all([
    supabase
      .from("organization_users")
      .select(
        `
        profile_id, manager_id,
        profile:profiles!organization_users_profile_id_fkey ( first_name, last_name, email )
      `
      )
      .returns<OrgUserRow[]>(),
    supabase
      .from("activity_snapshots")
      .select(
        `
        id, profile_id, captured_at, status, focus_score, tool_category,
        source_client, captured_by_agent_version, consent_version, window_minutes,
        profile:profiles!activity_snapshots_profile_id_fkey ( first_name, last_name, email )
      `
      )
      .gte("captured_at", `${today}T00:00:00Z`)
      .lte("captured_at", `${today}T23:59:59Z`)
      .order("captured_at", { ascending: false })
      .returns<ActivityRow[]>(),
    supabase
      .from("activity_consents")
      .select("profile_id, consented, consented_at, revoked_at, disclosure, consent_version")
      .returns<ConsentRow[]>(),
    supabase
      .from("activity_consents")
      .select("profile_id, consented, consented_at, revoked_at, disclosure, consent_version")
      .eq("profile_id", session.userId)
      .maybeSingle<ConsentRow>(),
  ])

  if (rosterRes.error) throw new Error(rosterRes.error.message)
  if (snapshotsRes.error) throw new Error(snapshotsRes.error.message)
  if (consentsRes.error) throw new Error(consentsRes.error.message)
  if (myConsentRes.error) throw new Error(myConsentRes.error.message)

  const visibleRoster = filterRoster(rosterRes.data ?? [], session.userId, session.role)
  const visibleProfiles = new Set(visibleRoster.map((row) => row.profile_id))
  const consents = new Map((consentsRes.data ?? []).map((row) => [row.profile_id, row]))
  const rows = (snapshotsRes.data ?? []).filter((row) => visibleProfiles.has(row.profile_id))

  const byProfile = new Map<string, ActivityRow[]>()
  for (const row of rows) {
    byProfile.set(row.profile_id, [...(byProfile.get(row.profile_id) ?? []), row])
  }

  let focusSum = 0
  let focusCount = 0
  let activeMinutes = 0
  let idleMinutes = 0
  let breakMinutes = 0
  let focusMinutes = 0
  let collaborationMinutes = 0
  const byStatus: Record<ActivityStatus, number> = { active: 0, idle: 0, on_break: 0, offline: 0 }
  const byCategory: Record<string, number> = {}

  const people = Array.from(byProfile.entries()).map(([profileId, snapshots]) => {
    const latest = snapshots[0]
    byStatus[latest.status] += 1

    let personFocusSum = 0
    let personFocusCount = 0
    let personActiveMinutes = 0
    let personIdleMinutes = 0
    let personBreakMinutes = 0
    let personFocusMinutes = 0
    let personCollaborationMinutes = 0
    const categoryCounts = new Map<ToolCategory, number>()

    for (const snapshot of snapshots) {
      const minutes = snapshot.window_minutes || ACTIVITY_WINDOW_MINUTES
      if (snapshot.status === "active") {
        activeMinutes += minutes
        personActiveMinutes += minutes
      }
      if (snapshot.status === "idle") {
        idleMinutes += minutes
        personIdleMinutes += minutes
      }
      if (snapshot.status === "on_break") {
        breakMinutes += minutes
        personBreakMinutes += minutes
      }
      if (snapshot.focus_score != null) {
        focusSum += snapshot.focus_score
        focusCount += 1
        personFocusSum += snapshot.focus_score
        personFocusCount += 1
      }
      if (snapshot.tool_category) {
        byCategory[snapshot.tool_category] = (byCategory[snapshot.tool_category] ?? 0) + 1
        categoryCounts.set(snapshot.tool_category, (categoryCounts.get(snapshot.tool_category) ?? 0) + 1)
        if (focusCategories.has(snapshot.tool_category)) {
          focusMinutes += minutes
          personFocusMinutes += minutes
        }
        if (collaborationCategories.has(snapshot.tool_category)) {
          collaborationMinutes += minutes
          personCollaborationMinutes += minutes
        }
      }
    }

    const topCategory =
      Array.from(categoryCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
    const name =
      `${latest.profile?.first_name ?? ""} ${latest.profile?.last_name ?? ""}`.trim() ||
      latest.profile?.email ||
      profileId
    const consent = consents.get(profileId)

    return {
      profileId,
      name,
      email: latest.profile?.email ?? "",
      latestStatus: latest.status,
      latestAt: latest.captured_at,
      activeMinutes: personActiveMinutes,
      idleMinutes: personIdleMinutes,
      breakMinutes: personBreakMinutes,
      focusMinutes: personFocusMinutes,
      collaborationMinutes: personCollaborationMinutes,
      avgFocus: personFocusCount === 0 ? null : Math.round(personFocusSum / personFocusCount),
      topCategory,
      snapshots: snapshots.length,
      consented: consent?.consented ?? false,
    }
  })

  const timeline = rows.slice(0, 18).map((row) => {
    const name =
      `${row.profile?.first_name ?? ""} ${row.profile?.last_name ?? ""}`.trim() ||
      row.profile?.email ||
      row.profile_id
    return {
      id: row.id,
      profileId: row.profile_id,
      name,
      capturedAt: row.captured_at,
      status: row.status,
      category: row.tool_category,
      sourceClient: row.source_client,
    }
  })

  const myConsent = myConsentRes.data

  return {
    rows: people.sort((a, b) => new Date(b.latestAt).getTime() - new Date(a.latestAt).getTime()),
    timeline,
    consent: {
      consented: myConsent?.consented ?? false,
      consentedAt: myConsent?.consented_at ?? null,
      revokedAt: myConsent?.revoked_at ?? null,
      disclosure: myConsent?.disclosure ?? ACTIVITY_DISCLOSURE,
      version: myConsent?.consent_version ?? ACTIVITY_CONSENT_VERSION,
    },
    scope: getScope(session.role),
    totals: {
      snapshots: rows.length,
      peopleWithSignal: people.length,
      activeNow: people.filter((person) => person.latestStatus === "active").length,
      activeMinutes,
      idleMinutes,
      breakMinutes,
      focusMinutes,
      collaborationMinutes,
      avgFocus: focusCount === 0 ? null : Math.round(focusSum / focusCount),
      byStatus,
      byCategory,
    },
  }
}

function filterRoster(rows: OrgUserRow[], userId: string, role: OrgRole) {
  if (role === "manager") {
    return rows.filter((row) => row.profile_id === userId || row.manager_id === userId)
  }
  if (role === "employee") {
    return rows.filter((row) => row.profile_id === userId)
  }
  return rows
}

function getScope(role: OrgRole): ActivityData["scope"] {
  if (role === "manager") return "team"
  if (role === "employee") return "personal"
  return "organization"
}
