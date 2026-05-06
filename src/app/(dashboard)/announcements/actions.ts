"use server"

import { revalidatePath } from "next/cache"

import { createClient } from "@/lib/supabase/server"
import { requireMembership } from "@/lib/auth/session"
import {
  canPublish,
  type AnnouncementAudience,
  type AnnouncementPriority,
} from "@/lib/announcements/queries"

export type ActionState = { ok: boolean; error: string | null }

const VALID_AUDIENCE: AnnouncementAudience[] = ["all", "department", "managers"]
const VALID_PRIORITY: AnnouncementPriority[] = ["normal", "high", "urgent"]

export async function createAnnouncement(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const session = await requireMembership()
  if (!canPublish(session.role)) {
    return { ok: false, error: "Tu rol no puede publicar comunicados." }
  }

  const title = String(formData.get("title") ?? "").trim()
  const body = String(formData.get("body") ?? "").trim()
  const audience = String(formData.get("audience") ?? "all") as AnnouncementAudience
  const priority = String(formData.get("priority") ?? "normal") as AnnouncementPriority
  const departmentId = String(formData.get("department_id") ?? "") || null
  const pinned = formData.get("pinned") === "on"

  if (title.length < 3) return { ok: false, error: "El título debe tener al menos 3 caracteres." }
  if (body.length < 10) return { ok: false, error: "El contenido debe tener al menos 10 caracteres." }
  if (!VALID_AUDIENCE.includes(audience)) return { ok: false, error: "Audiencia inválida." }
  if (!VALID_PRIORITY.includes(priority)) return { ok: false, error: "Prioridad inválida." }
  if (audience === "department" && !departmentId) {
    return { ok: false, error: "Selecciona un departamento para la audiencia segmentada." }
  }

  const supabase = await createClient()
  const { error } = await supabase.from("announcements").insert({
    organization_id: session.organizationId,
    author_id: session.userId,
    title,
    body,
    audience,
    department_id: audience === "department" ? departmentId : null,
    priority,
    pinned,
    published_at: new Date().toISOString(),
  })

  if (error) return { ok: false, error: error.message }
  revalidatePath("/announcements")
  return { ok: true, error: null }
}
