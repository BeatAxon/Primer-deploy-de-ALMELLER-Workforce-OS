"use server"

import { revalidatePath } from "next/cache"

import { createClient } from "@/lib/supabase/server"
import { requireMembership } from "@/lib/auth/session"
import type { LeaveType } from "@/lib/leave-requests/queries"

export type ActionState = { ok: boolean; error: string | null }

const VALID_TYPES: LeaveType[] = ["vacation", "sick", "personal", "remote", "unpaid", "other"]

function validateDates(start: string, end: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) return "Fecha de inicio inválida."
  if (!/^\d{4}-\d{2}-\d{2}$/.test(end)) return "Fecha de término inválida."
  if (end < start) return "La fecha de término no puede ser anterior al inicio."
  return null
}

// -----------------------------------------------------------------------------
// createRequest — empleado crea su solicitud (RLS: leave: self insert).
// -----------------------------------------------------------------------------
export async function createRequest(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const session = await requireMembership()
  const supabase = await createClient()

  const type = String(formData.get("type") ?? "") as LeaveType
  const start_date = String(formData.get("start_date") ?? "")
  const end_date = String(formData.get("end_date") ?? "")
  const reason = String(formData.get("reason") ?? "").trim()

  if (!VALID_TYPES.includes(type)) {
    return { ok: false, error: "Tipo de solicitud inválido." }
  }
  const dateErr = validateDates(start_date, end_date)
  if (dateErr) return { ok: false, error: dateErr }
  if (reason.length < 5) {
    return { ok: false, error: "El motivo debe tener al menos 5 caracteres." }
  }

  const { error } = await supabase.from("leave_requests").insert({
    organization_id: session.organizationId,
    profile_id: session.userId,
    type,
    start_date,
    end_date,
    reason,
    status: "pending",
  })

  if (error) return { ok: false, error: error.message }
  revalidatePath("/leave-requests")
  return { ok: true, error: null }
}

// -----------------------------------------------------------------------------
// cancelRequest — autor cancela su solicitud si sigue pending.
// RLS: "leave: self cancel while pending".
// -----------------------------------------------------------------------------
export async function cancelRequest(formData: FormData): Promise<ActionState> {
  const session = await requireMembership()
  const supabase = await createClient()
  const id = String(formData.get("id") ?? "")
  if (!id) return { ok: false, error: "Solicitud inválida." }

  const { error } = await supabase
    .from("leave_requests")
    .update({ status: "cancelled" })
    .eq("id", id)
    .eq("profile_id", session.userId)
    .eq("status", "pending")

  if (error) return { ok: false, error: error.message }
  revalidatePath("/leave-requests")
  return { ok: true, error: null }
}

// -----------------------------------------------------------------------------
// approveRequest / rejectRequest — owner/admin/hr_manager/manager.
// RLS: "leave: approvers update".
// -----------------------------------------------------------------------------
async function decide(
  formData: FormData,
  status: "approved" | "rejected"
): Promise<ActionState> {
  const session = await requireMembership()
  const supabase = await createClient()
  const id = String(formData.get("id") ?? "")
  const decision_note = String(formData.get("decision_note") ?? "").trim() || null
  if (!id) return { ok: false, error: "Solicitud inválida." }

  const { error } = await supabase
    .from("leave_requests")
    .update({
      status,
      decision_note,
      approver_id: session.userId,
      decided_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("status", "pending")

  if (error) return { ok: false, error: error.message }
  revalidatePath("/leave-requests")
  return { ok: true, error: null }
}

export async function approveRequest(formData: FormData): Promise<ActionState> {
  return decide(formData, "approved")
}

export async function rejectRequest(formData: FormData): Promise<ActionState> {
  return decide(formData, "rejected")
}

// Wrapper void-returning para <form action={...}> en MyRequestsList.
// No propagamos el error al UI porque el botón de cancelar no tiene superficie
// para mostrarlo; el caso feliz es el 99% (solicitud pending propia).
export async function cancelRequestFormAction(formData: FormData): Promise<void> {
  await cancelRequest(formData)
}
