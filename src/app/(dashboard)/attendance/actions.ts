"use server"

import { revalidatePath } from "next/cache"

import { createClient } from "@/lib/supabase/server"
import { requireMembership } from "@/lib/auth/session"
import {
  todayISODate,
  type AttendanceLog,
} from "@/lib/attendance/queries"

export type ActionResult = { ok: true } | { ok: false; error: string }

async function fetchToday(): Promise<{ session: Awaited<ReturnType<typeof requireMembership>>; log: AttendanceLog | null; supabase: Awaited<ReturnType<typeof createClient>> }> {
  const session = await requireMembership()
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("attendance_logs")
    .select("*")
    .eq("profile_id", session.userId)
    .eq("work_date", todayISODate())
    .maybeSingle<AttendanceLog>()
  if (error) throw new Error(error.message)
  return { session, log: data, supabase }
}

// Política interna: atrasado si clock_in después de 09:15 local.
function computeArrivalStatus(clockInISO: string): "present" | "late" {
  const d = new Date(clockInISO)
  const minutes = d.getHours() * 60 + d.getMinutes()
  return minutes > 9 * 60 + 15 ? "late" : "present"
}

export async function clockIn(): Promise<ActionResult> {
  const { session, log, supabase } = await fetchToday()

  if (log?.clock_in && !log.clock_out) {
    return { ok: false, error: "Ya marcaste entrada hoy." }
  }
  if (log?.clock_out) {
    return { ok: false, error: "Ya cerraste tu jornada. Edita con RR.HH. si necesitas ajustarla." }
  }

  const nowISO = new Date().toISOString()
  const status = computeArrivalStatus(nowISO)

  const { error } = await supabase
    .from("attendance_logs")
    .upsert(
      {
        organization_id: session.organizationId,
        profile_id: session.userId,
        work_date: todayISODate(),
        clock_in: nowISO,
        status,
        source: "web",
      },
      { onConflict: "profile_id,work_date" }
    )

  if (error) return { ok: false, error: error.message }
  revalidatePath("/attendance")
  return { ok: true }
}

export async function startBreak(): Promise<ActionResult> {
  const { log, supabase } = await fetchToday()
  if (!log?.clock_in) return { ok: false, error: "Primero marca tu entrada." }
  if (log.clock_out) return { ok: false, error: "La jornada ya está cerrada." }
  if (log.break_started_at) return { ok: false, error: "Ya estás en pausa." }

  const { error } = await supabase
    .from("attendance_logs")
    .update({ break_started_at: new Date().toISOString() })
    .eq("id", log.id)

  if (error) return { ok: false, error: error.message }
  revalidatePath("/attendance")
  return { ok: true }
}

export async function endBreak(): Promise<ActionResult> {
  const { log, supabase } = await fetchToday()
  if (!log?.break_started_at) return { ok: false, error: "No hay pausa activa." }
  if (log.clock_out) return { ok: false, error: "La jornada ya está cerrada." }

  const delta = Math.max(
    0,
    Math.floor((Date.now() - new Date(log.break_started_at).getTime()) / 60000)
  )

  const { error } = await supabase
    .from("attendance_logs")
    .update({
      break_started_at: null,
      break_minutes: log.break_minutes + delta,
    })
    .eq("id", log.id)

  if (error) return { ok: false, error: error.message }
  revalidatePath("/attendance")
  return { ok: true }
}

export async function clockOut(): Promise<ActionResult> {
  const { log, supabase } = await fetchToday()
  if (!log?.clock_in) return { ok: false, error: "No puedes marcar salida sin haber marcado entrada." }
  if (log.clock_out) return { ok: false, error: "Ya marcaste salida hoy." }

  const nowISO = new Date().toISOString()

  // cerrar pausa activa si existe
  let breakMinutes = log.break_minutes
  if (log.break_started_at) {
    const delta = Math.max(
      0,
      Math.floor((Date.now() - new Date(log.break_started_at).getTime()) / 60000)
    )
    breakMinutes += delta
  }

  const totalMin = Math.max(
    0,
    Math.floor((new Date(nowISO).getTime() - new Date(log.clock_in).getTime()) / 60000) - breakMinutes
  )
  const totalHours = Math.round((totalMin / 60) * 100) / 100

  const { error } = await supabase
    .from("attendance_logs")
    .update({
      clock_out: nowISO,
      break_started_at: null,
      break_minutes: breakMinutes,
      total_hours: totalHours,
    })
    .eq("id", log.id)

  if (error) return { ok: false, error: error.message }
  revalidatePath("/attendance")
  return { ok: true }
}
