"use server"

import { revalidatePath } from "next/cache"

import { createClient } from "@/lib/supabase/server"
import { requireMembership } from "@/lib/auth/session"
import type { MeetingProvider, RsvpResponse } from "@/lib/meetings/queries"

export type ActionState = { ok: boolean; error: string | null }

const VALID_PROVIDER: MeetingProvider[] = ["internal", "google", "microsoft"]
const VALID_RSVP: RsvpResponse[] = ["pending", "accepted", "declined", "tentative"]

// -----------------------------------------------------------------------------
// createMeeting — cualquier miembro puede crear una reunión en su org.
// Persistimos provider='internal' por defecto; external_event_url queda libre
// para pegar un link de Meet/Teams. En fases futuras, al conectar Google/MS,
// esta misma función disparará la creación del evento externo y llenará el URL.
// -----------------------------------------------------------------------------
export async function createMeeting(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const session = await requireMembership()
  const supabase = await createClient()

  const title = String(formData.get("title") ?? "").trim()
  const description = String(formData.get("description") ?? "").trim() || null
  const date = String(formData.get("date") ?? "")
  const startTime = String(formData.get("start_time") ?? "")
  const endTime = String(formData.get("end_time") ?? "")
  const location = String(formData.get("location") ?? "").trim() || null
  const externalUrl = String(formData.get("external_event_url") ?? "").trim() || null
  const provider = String(formData.get("provider") ?? "internal") as MeetingProvider
  const participantIds = formData.getAll("participants").map(String).filter(Boolean)

  if (title.length < 3) return { ok: false, error: "El título debe tener al menos 3 caracteres." }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { ok: false, error: "Fecha inválida." }
  if (!/^\d{2}:\d{2}$/.test(startTime) || !/^\d{2}:\d{2}$/.test(endTime)) {
    return { ok: false, error: "Horas inválidas." }
  }
  if (!VALID_PROVIDER.includes(provider)) return { ok: false, error: "Proveedor inválido." }

  const startsAt = new Date(`${date}T${startTime}:00`)
  const endsAt = new Date(`${date}T${endTime}:00`)
  if (!(endsAt.getTime() > startsAt.getTime())) {
    return { ok: false, error: "La hora de término debe ser posterior al inicio." }
  }

  if (externalUrl && !/^https?:\/\//i.test(externalUrl)) {
    return { ok: false, error: "El enlace externo debe comenzar con http(s)://" }
  }

  const { data: meeting, error } = await supabase
    .from("meetings")
    .insert({
      organization_id: session.organizationId,
      organizer_id: session.userId,
      title,
      description,
      starts_at: startsAt.toISOString(),
      ends_at: endsAt.toISOString(),
      location,
      external_event_url: externalUrl,
      provider,
    })
    .select("id")
    .single<{ id: string }>()

  if (error || !meeting) {
    return { ok: false, error: error?.message ?? "No se pudo crear la reunión." }
  }

  // Participantes: organizador implícito + seleccionados (sin duplicados).
  const ids = Array.from(new Set([session.userId, ...participantIds]))
  const rows: { meeting_id: string; profile_id: string; response: RsvpResponse }[] = ids.map((pid) => ({
    meeting_id: meeting.id,
    profile_id: pid,
    response: pid === session.userId ? "accepted" : "pending",
  }))

  const { error: pErr } = await supabase.from("meeting_participants").insert(rows)
  if (pErr) {
    // Rollback manual: borramos la reunión para no dejar eventos huérfanos.
    await supabase.from("meetings").delete().eq("id", meeting.id)
    return { ok: false, error: pErr.message }
  }

  revalidatePath("/meetings")
  return { ok: true, error: null }
}

// -----------------------------------------------------------------------------
// respondToMeeting — RSVP del participante (RLS: self responds).
// -----------------------------------------------------------------------------
export async function respondToMeeting(formData: FormData): Promise<void> {
  const session = await requireMembership()
  const supabase = await createClient()
  const meetingId = String(formData.get("meeting_id") ?? "")
  const response = String(formData.get("response") ?? "") as RsvpResponse
  if (!meetingId || !VALID_RSVP.includes(response)) return

  await supabase
    .from("meeting_participants")
    .update({ response })
    .eq("meeting_id", meetingId)
    .eq("profile_id", session.userId)

  revalidatePath("/meetings")
}

// -----------------------------------------------------------------------------
// deleteMeeting — solo el organizador (RLS: organizer deletes).
// -----------------------------------------------------------------------------
export async function deleteMeeting(formData: FormData): Promise<void> {
  const session = await requireMembership()
  const supabase = await createClient()
  const meetingId = String(formData.get("meeting_id") ?? "")
  if (!meetingId) return

  await supabase
    .from("meetings")
    .delete()
    .eq("id", meetingId)
    .eq("organizer_id", session.userId)

  revalidatePath("/meetings")
}
