import { NextResponse } from "next/server"
import { createHash } from "node:crypto"

import { requireMembership } from "@/lib/auth/session"
import { createClient } from "@/lib/supabase/server"
import type { DevicePlatform } from "@/lib/supabase/database.types"

export const dynamic = "force-dynamic"

const allowedPlatforms: DevicePlatform[] = ["windows", "macos", "linux", "ios", "android", "web", "unknown"]
const forbiddenKeys = ["keys", "keystrokes", "screenshot", "screenRecording", "url", "windowTitle", "privateContent"]

type Payload = {
  fingerprint?: string | null
  displayName?: string | null
  platform?: string | null
  agentVersion?: string | null
}

export async function POST(request: Request) {
  const session = await requireMembership()
  const payload = (await request.json().catch(() => null)) as Payload | null
  if (!payload) return NextResponse.json({ error: "Payload JSON inválido." }, { status: 400 })

  const rejected = forbiddenKeys.filter((key) => Object.hasOwn(payload, key))
  if (rejected.length > 0) {
    return NextResponse.json(
      { error: "Registro rechazado: el endpoint no acepta señales invasivas.", rejectedKeys: rejected },
      { status: 422 }
    )
  }

  const fingerprint = String(payload.fingerprint || `${session.userId}:web-session`).slice(0, 240)
  const deviceFingerprintHash = createHash("sha256")
    .update(`${session.organizationId}:${session.userId}:${fingerprint}`)
    .digest("hex")
  const platform = allowedPlatforms.includes(payload.platform as DevicePlatform)
    ? (payload.platform as DevicePlatform)
    : "unknown"
  const displayName = String(payload.displayName || "Dispositivo de trabajo").slice(0, 160)

  const supabase = await createClient()
  const { data: device, error } = await supabase
    .from("devices")
    .upsert(
      {
        organization_id: session.organizationId,
        device_fingerprint_hash: deviceFingerprintHash,
        display_name: displayName,
        platform,
        agent_version: payload.agentVersion?.slice(0, 80) ?? null,
        registered_by: session.userId,
      },
      { onConflict: "organization_id,device_fingerprint_hash" }
    )
    .select("id, display_name, platform")
    .single<{ id: string; display_name: string; platform: DevicePlatform }>()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const { data: assignment } = await supabase
    .from("device_assignments")
    .select("id")
    .eq("organization_id", session.organizationId)
    .eq("device_id", device.id)
    .eq("profile_id", session.userId)
    .is("revoked_at", null)
    .maybeSingle()

  if (!assignment) {
    await supabase.from("device_assignments").insert({
      organization_id: session.organizationId,
      device_id: device.id,
      profile_id: session.userId,
      assigned_by: session.userId,
      is_primary: true,
    })
  }

  return NextResponse.json({
    ok: true,
    device,
    ethicalContract: {
      allowed: ["heartbeats", "presence_status", "tool_category", "aggregate_time"],
      forbidden: ["keylogging", "screenshots", "screen_recording", "private_content", "sensitive_urls"],
    },
  })
}

