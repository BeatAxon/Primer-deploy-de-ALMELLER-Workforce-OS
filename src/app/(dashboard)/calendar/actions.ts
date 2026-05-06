"use server"

import { revalidatePath } from "next/cache"

import { requireMembership } from "@/lib/auth/session"
import { createClient } from "@/lib/supabase/server"
import { canManageCalendar } from "@/lib/calendar/queries"
import type { CalendarEventType } from "@/lib/supabase/database.types"

export type CalendarActionState = {
  ok: boolean
  message: string
}

const eventTypes: CalendarEventType[] = ["internal", "organization", "reminder", "deadline", "holiday"]

export async function createCalendarEvent(
  _previousState: CalendarActionState,
  formData: FormData
): Promise<CalendarActionState> {
  const session = await requireMembership()
  if (!canManageCalendar(session.role)) {
    return { ok: false, message: "Tu rol no puede crear eventos internos." }
  }

  const parsed = parseEventForm(formData)
  if (!parsed.ok) return { ok: false, message: parsed.message }

  const supabase = await createClient()
  const { error } = await supabase.from("calendar_events").insert({
    organization_id: session.organizationId,
    created_by: session.userId,
    source_provider: "internal",
    ...parsed.values,
  })

  if (error) return { ok: false, message: error.message }
  revalidatePath("/calendar")
  return { ok: true, message: "Evento creado." }
}

export async function updateCalendarEvent(
  _previousState: CalendarActionState,
  formData: FormData
): Promise<CalendarActionState> {
  const session = await requireMembership()
  if (!canManageCalendar(session.role)) {
    return { ok: false, message: "Tu rol no puede editar eventos internos." }
  }

  const id = String(formData.get("event_id") ?? "")
  if (!id) return { ok: false, message: "Evento inválido." }

  const parsed = parseEventForm(formData)
  if (!parsed.ok) return { ok: false, message: parsed.message }

  const supabase = await createClient()
  const { error } = await supabase
    .from("calendar_events")
    .update(parsed.values)
    .eq("id", id)
    .eq("organization_id", session.organizationId)

  if (error) return { ok: false, message: error.message }
  revalidatePath("/calendar")
  return { ok: true, message: "Evento actualizado." }
}

function parseEventForm(formData: FormData):
  | {
      ok: true
      values: {
        title: string
        description: string | null
        event_type: CalendarEventType
        starts_at: string
        ends_at: string
        all_day: boolean
        location: string | null
      }
    }
  | { ok: false; message: string } {
  const title = String(formData.get("title") ?? "").trim()
  const description = String(formData.get("description") ?? "").trim() || null
  const eventType = String(formData.get("event_type") ?? "internal") as CalendarEventType
  const date = String(formData.get("date") ?? "")
  const startTime = String(formData.get("start_time") ?? "09:00")
  const endTime = String(formData.get("end_time") ?? "10:00")
  const allDay = formData.get("all_day") === "on"
  const location = String(formData.get("location") ?? "").trim() || null

  if (title.length < 3) return { ok: false, message: "El título debe tener al menos 3 caracteres." }
  if (!eventTypes.includes(eventType)) return { ok: false, message: "Tipo de evento inválido." }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { ok: false, message: "Fecha inválida." }

  const startsAt = allDay ? new Date(`${date}T00:00:00`) : new Date(`${date}T${startTime}:00`)
  const endsAt = allDay ? new Date(`${date}T23:59:00`) : new Date(`${date}T${endTime}:00`)
  if (!(endsAt.getTime() > startsAt.getTime())) {
    return { ok: false, message: "La hora de término debe ser posterior al inicio." }
  }

  return {
    ok: true,
    values: {
      title,
      description,
      event_type: eventType,
      starts_at: startsAt.toISOString(),
      ends_at: endsAt.toISOString(),
      all_day: allDay,
      location,
    },
  }
}
