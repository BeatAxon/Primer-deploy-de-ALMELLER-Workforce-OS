"use server"

import { revalidatePath } from "next/cache"

import {
  ACTIVITY_CONSENT_VERSION,
  ACTIVITY_DISCLOSURE,
} from "@/lib/activity/queries"
import { requireMembership } from "@/lib/auth/session"
import { createClient } from "@/lib/supabase/server"

export async function grantActivityConsent(): Promise<void> {
  const session = await requireMembership()
  const supabase = await createClient()
  await supabase.from("activity_consents").upsert(
    {
      organization_id: session.organizationId,
      profile_id: session.userId,
      consented: true,
      consent_version: ACTIVITY_CONSENT_VERSION,
      consented_at: new Date().toISOString(),
      revoked_at: null,
      disclosure: ACTIVITY_DISCLOSURE,
    },
    { onConflict: "organization_id,profile_id" }
  )
  revalidatePath("/activity")
}

export async function revokeActivityConsent(): Promise<void> {
  const session = await requireMembership()
  const supabase = await createClient()
  await supabase.from("activity_consents").upsert(
    {
      organization_id: session.organizationId,
      profile_id: session.userId,
      consented: false,
      consent_version: ACTIVITY_CONSENT_VERSION,
      revoked_at: new Date().toISOString(),
      disclosure: ACTIVITY_DISCLOSURE,
    },
    { onConflict: "organization_id,profile_id" }
  )
  revalidatePath("/activity")
}
