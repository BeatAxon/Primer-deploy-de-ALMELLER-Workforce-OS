"use server"

import { revalidatePath } from "next/cache"

import { requireMembership } from "@/lib/auth/session"
import { hasPermission } from "@/lib/access/enforce"
import { createClient } from "@/lib/supabase/server"
import type { MaritalStatus, PaymentMethod, WorkModality } from "@/lib/supabase/database.types"

export type SettingsActionState = { ok: boolean; error: string | null }

const allowedWorkModalities: WorkModality[] = ["onsite", "remote", "hybrid", "field"]
const allowedMaritalStatuses: MaritalStatus[] = ["single", "married", "divorced", "widowed", "domestic_partnership", "other"]
const allowedPaymentMethods: PaymentMethod[] = ["bank_transfer", "cash", "check", "other"]

export async function updateProfile(
  _prev: SettingsActionState,
  formData: FormData
): Promise<SettingsActionState> {
  const session = await requireMembership()
  const firstName = String(formData.get("first_name") ?? "").trim() || null
  const lastName = String(formData.get("last_name") ?? "").trim() || null
  const avatarUrl = String(formData.get("avatar_url") ?? "").trim() || null

  if (avatarUrl && !/^https?:\/\//i.test(avatarUrl)) {
    return { ok: false, error: "La URL del avatar debe comenzar con http(s)://" }
  }

  const supabase = await createClient()
  const { error } = await supabase
    .from("profiles")
    .update({ first_name: firstName, last_name: lastName, avatar_url: avatarUrl })
    .eq("id", session.userId)

  if (error) return { ok: false, error: error.message }
  revalidatePath("/settings")
  return { ok: true, error: null }
}

export async function updateMyEmployeeDetails(
  _prev: SettingsActionState,
  formData: FormData
): Promise<SettingsActionState> {
  const session = await requireMembership()
  const personalEmail = readText(formData, "personal_email")
  if (personalEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(personalEmail)) {
    return { ok: false, error: "Ingresa un email personal válido." }
  }

  const supabase = await createClient()
  const { error } = await supabase.from("employee_details").upsert(
    {
      organization_id: session.organizationId,
      profile_id: session.userId,
      identity_document: readText(formData, "identity_document"),
      personal_phone: readText(formData, "personal_phone"),
      emergency_phone: readText(formData, "emergency_phone"),
      personal_email: personalEmail,
      address: readText(formData, "address"),
      birth_date: readDate(formData, "birth_date"),
      nationality: readText(formData, "nationality"),
      marital_status: readOptionalEnum(formData, "marital_status", allowedMaritalStatuses),
      emergency_contact_name: readText(formData, "emergency_contact_name"),
      emergency_contact_relationship: readText(formData, "emergency_contact_relationship"),
      work_modality: readEnum(formData, "work_modality", allowedWorkModalities, "onsite"),
      payment_method: readOptionalEnum(formData, "payment_method", allowedPaymentMethods),
      bank_name: readText(formData, "bank_name"),
      bank_account_number: readText(formData, "bank_account_number"),
    },
    { onConflict: "organization_id,profile_id" }
  )

  if (error) return { ok: false, error: error.message }
  revalidatePath("/settings")
  return { ok: true, error: null }
}

export async function updateOrganization(
  _prev: SettingsActionState,
  formData: FormData
): Promise<SettingsActionState> {
  const session = await requireMembership()
  if ((session.role !== "owner" && session.role !== "admin") || !(await hasPermission(session, "settings.manage"))) {
    return { ok: false, error: "Tu rol no puede editar la organización." }
  }

  const name = String(formData.get("name") ?? "").trim()
  const slug = String(formData.get("slug") ?? "").trim() || null
  const domain = String(formData.get("domain") ?? "").trim() || null

  if (name.length < 2) return { ok: false, error: "El nombre debe tener al menos 2 caracteres." }
  if (slug && !/^[a-z0-9-]+$/.test(slug)) {
    return { ok: false, error: "El slug solo puede usar minúsculas, números y guiones." }
  }

  const supabase = await createClient()
  const { error } = await supabase
    .from("organizations")
    .update({ name, slug, domain })
    .eq("id", session.organizationId)

  if (error) return { ok: false, error: error.message }
  revalidatePath("/settings")
  return { ok: true, error: null }
}

function readText(formData: FormData, key: string): string | null {
  return String(formData.get(key) ?? "").trim() || null
}

function readDate(formData: FormData, key: string): string | null {
  const value = readText(formData, key)
  return value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null
}

function readEnum<T extends string>(formData: FormData, key: string, allowed: readonly T[], fallback: T): T {
  const value = String(formData.get(key) ?? fallback) as T
  return allowed.includes(value) ? value : fallback
}

function readOptionalEnum<T extends string>(formData: FormData, key: string, allowed: readonly T[]): T | null {
  const value = String(formData.get(key) ?? "")
  return allowed.includes(value as T) ? (value as T) : null
}
