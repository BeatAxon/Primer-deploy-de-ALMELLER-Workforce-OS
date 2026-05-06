import { NextResponse } from "next/server"
import { createHash } from "node:crypto"

import {
  ACTIVITY_CONSENT_VERSION,
  ACTIVITY_WINDOW_MINUTES,
} from "@/lib/activity/queries"
import { requireMembership } from "@/lib/auth/session"
import { createClient } from "@/lib/supabase/server"
import type { ActivityStatus, DevicePlatform, ToolCategory } from "@/lib/supabase/database.types"

export const dynamic = "force-dynamic"

const allowedStatuses: ActivityStatus[] = ["active", "idle", "on_break", "offline"]
const allowedCategories: ToolCategory[] = [
  "coding",
  "docs",
  "meeting",
  "email",
  "crm",
  "design",
  "support",
  "finance",
  "generic",
  "offline",
]
const allowedSources = ["web", "desktop_companion", "mobile", "integration"] as const
const allowedPlatforms: DevicePlatform[] = ["windows", "macos", "linux", "ios", "android", "web", "unknown"]
const invasiveKeys = new Set([
  "keys",
  "keystrokes",
  "screenshot",
  "screenshotUrl",
  "screenRecording",
  "url",
  "urls",
  "windowTitle",
  "windowTitles",
  "fileName",
  "fileContent",
  "privateContent",
])

type Payload = {
  status?: string
  focusScore?: number | null
  toolCategory?: string | null
  capturedAt?: string | null
  sourceClient?: string | null
  agentVersion?: string | null
  windowMinutes?: number | null
  consentVersion?: string | null
  device?: {
    fingerprint?: string | null
    displayName?: string | null
    platform?: string | null
  } | null
  activeSeconds?: number | null
  idleSeconds?: number | null
  focusSeconds?: number | null
  collaborationSeconds?: number | null
}

export async function POST(request: Request) {
  const session = await requireMembership()
  const payload = (await request.json().catch(() => null)) as Payload | null
  if (!payload) {
    return NextResponse.json({ error: "Payload JSON inválido." }, { status: 400 })
  }
  const invasive = findInvasiveKeys(payload)
  if (invasive.length > 0) {
    return NextResponse.json(
      {
        error: "Payload rechazado: ALMELLER no acepta señales invasivas.",
        rejectedKeys: invasive,
        acceptedSignals: ["status", "focusScore", "toolCategory", "device", "activeSeconds", "idleSeconds", "focusSeconds", "collaborationSeconds"],
      },
      { status: 422 }
    )
  }

  const status = normalizeStatus(payload.status)
  if (!status) {
    return NextResponse.json({ error: "status debe ser active, idle, on_break u offline." }, { status: 400 })
  }

  const toolCategory = normalizeCategory(payload.toolCategory)
  const sourceClient = normalizeSource(payload.sourceClient)
  const focusScore = normalizeFocus(payload.focusScore)
  const windowMinutes = normalizeWindow(payload.windowMinutes)
  const capturedAt = normalizeCapturedAt(payload.capturedAt)
  const consentVersion = payload.consentVersion || ACTIVITY_CONSENT_VERSION
  const seconds = normalizeSeconds(payload, status, windowMinutes)

  const supabase = await createClient()
  const { data: consent, error: consentError } = await supabase
    .from("activity_consents")
    .select("consented, consent_version")
    .eq("organization_id", session.organizationId)
    .eq("profile_id", session.userId)
    .maybeSingle<{ consented: boolean; consent_version: string }>()

  if (consentError) {
    return NextResponse.json({ error: consentError.message }, { status: 500 })
  }
  if (!consent?.consented) {
    return NextResponse.json(
      {
        error: "Consentimiento requerido antes de recibir snapshots.",
        consentRequired: true,
        consentVersion: ACTIVITY_CONSENT_VERSION,
      },
      { status: 403 }
    )
  }

  const device = await upsertDevice(supabase, session.organizationId, session.userId, {
    fingerprint: payload.device?.fingerprint,
    displayName: payload.device?.displayName,
    platform: payload.device?.platform,
    agentVersion: payload.agentVersion,
    status,
    capturedAt,
  })
  if (device.error) return NextResponse.json({ error: device.error }, { status: 500 })

  const { data: heartbeat, error: heartbeatError } = await supabase
    .from("device_heartbeats")
    .insert({
      organization_id: session.organizationId,
      profile_id: session.userId,
      device_id: device.id,
      captured_at: capturedAt,
      status,
      focus_score: focusScore,
      tool_category: toolCategory,
      active_seconds: seconds.activeSeconds,
      idle_seconds: seconds.idleSeconds,
      focus_seconds: seconds.focusSeconds,
      collaboration_seconds: seconds.collaborationSeconds,
      source_client: sourceClient,
      agent_version: payload.agentVersion?.slice(0, 80) ?? null,
      consent_version: consentVersion,
      metadata: {
        ethical_contract: "no_keylogging_no_screenshots_no_urls_no_private_content",
      },
    })
    .select("id, captured_at")
    .single<{ id: string; captured_at: string }>()

  if (heartbeatError) return NextResponse.json({ error: heartbeatError.message }, { status: 500 })

  const { data, error } = await supabase
    .from("activity_snapshots")
    .insert({
      organization_id: session.organizationId,
      profile_id: session.userId,
      captured_at: capturedAt,
      status,
      focus_score: focusScore,
      tool_category: toolCategory,
      source_client: sourceClient,
      captured_by_agent_version: payload.agentVersion?.slice(0, 80) ?? null,
      consent_version: consentVersion,
      window_minutes: windowMinutes,
      device_id: device.id,
      heartbeat_id: heartbeat.id,
    })
    .select("id, captured_at")
    .single<{ id: string; captured_at: string }>()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({
    ok: true,
    id: data.id,
    deviceId: device.id,
    heartbeatId: heartbeat.id,
    capturedAt: data.captured_at,
    acceptedSignals: {
      status: true,
      focusScore: true,
      toolCategory: true,
    },
    rejectedSignals: ["keystrokes", "screenshots", "urls", "window_titles", "private_content"],
  })
}

async function upsertDevice(
  supabase: Awaited<ReturnType<typeof createClient>>,
  organizationId: string,
  profileId: string,
  input: {
    fingerprint?: string | null
    displayName?: string | null
    platform?: string | null
    agentVersion?: string | null
    status: ActivityStatus
    capturedAt: string
  }
): Promise<{ id: string; error: string | null }> {
  const fingerprint = String(input.fingerprint || `${profileId}:web-session`).slice(0, 240)
  const hash = createHash("sha256").update(`${organizationId}:${profileId}:${fingerprint}`).digest("hex")
  const platform = allowedPlatforms.includes(input.platform as DevicePlatform)
    ? (input.platform as DevicePlatform)
    : "unknown"
  const displayName = String(input.displayName || (platform === "web" ? "Navegador web" : "Dispositivo de trabajo")).slice(0, 160)

  const { data: device, error } = await supabase
    .from("devices")
    .upsert(
      {
        organization_id: organizationId,
        device_fingerprint_hash: hash,
        display_name: displayName,
        platform,
        agent_version: input.agentVersion?.slice(0, 80) ?? null,
        status: input.status,
        last_seen_at: input.capturedAt,
        registered_by: profileId,
      },
      { onConflict: "organization_id,device_fingerprint_hash" }
    )
    .select("id")
    .single<{ id: string }>()

  if (error) return { id: "", error: error.message }

  const { data: assignment } = await supabase
    .from("device_assignments")
    .select("id")
    .eq("organization_id", organizationId)
    .eq("device_id", device.id)
    .eq("profile_id", profileId)
    .is("revoked_at", null)
    .maybeSingle<{ id: string }>()

  if (!assignment) {
    await supabase.from("device_assignments").insert({
      organization_id: organizationId,
      device_id: device.id,
      profile_id: profileId,
      assigned_by: profileId,
      is_primary: true,
    })
  }

  return { id: device.id, error: null }
}

function findInvasiveKeys(value: unknown, prefix = ""): string[] {
  if (!value || typeof value !== "object") return []
  const found: string[] = []
  for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
    const path = prefix ? `${prefix}.${key}` : key
    if (invasiveKeys.has(key)) found.push(path)
    found.push(...findInvasiveKeys(nested, path))
  }
  return found
}

function normalizeStatus(value: string | undefined): ActivityStatus | null {
  return allowedStatuses.includes(value as ActivityStatus) ? (value as ActivityStatus) : null
}

function normalizeCategory(value: string | null | undefined): ToolCategory | null {
  if (!value) return null
  return allowedCategories.includes(value as ToolCategory) ? (value as ToolCategory) : null
}

function normalizeSource(value: string | null | undefined): (typeof allowedSources)[number] {
  return allowedSources.includes(value as (typeof allowedSources)[number])
    ? (value as (typeof allowedSources)[number])
    : "web"
}

function normalizeFocus(value: number | null | undefined): number | null {
  if (value == null) return null
  if (!Number.isFinite(value)) return null
  return Math.max(0, Math.min(100, Math.round(value)))
}

function normalizeWindow(value: number | null | undefined): number {
  if (value == null || !Number.isFinite(value)) return ACTIVITY_WINDOW_MINUTES
  return Math.max(1, Math.min(30, Math.round(value)))
}

function normalizeSeconds(payload: Payload, status: ActivityStatus, windowMinutes: number) {
  const windowSeconds = windowMinutes * 60
  const activeSeconds = clampSeconds(payload.activeSeconds, status === "active" ? windowSeconds : 0)
  const idleSeconds = clampSeconds(payload.idleSeconds, status === "idle" ? windowSeconds : 0)
  return {
    activeSeconds,
    idleSeconds,
    focusSeconds: clampSeconds(payload.focusSeconds, payload.toolCategory && focusCategories.has(payload.toolCategory as ToolCategory) ? activeSeconds : 0),
    collaborationSeconds: clampSeconds(payload.collaborationSeconds, payload.toolCategory && collaborationCategories.has(payload.toolCategory as ToolCategory) ? activeSeconds : 0),
  }
}

const collaborationCategories = new Set<ToolCategory>(["meeting", "email", "crm", "support"])
const focusCategories = new Set<ToolCategory>(["coding", "docs", "design", "finance", "crm"])

function clampSeconds(value: number | null | undefined, fallback: number) {
  if (value == null || !Number.isFinite(value)) return fallback
  return Math.max(0, Math.min(86400, Math.round(value)))
}

function normalizeCapturedAt(value: string | null | undefined): string {
  if (!value) return new Date().toISOString()
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return new Date().toISOString()
  return date.toISOString()
}
