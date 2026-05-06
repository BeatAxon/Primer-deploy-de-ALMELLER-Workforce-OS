"use server"

import { revalidatePath } from "next/cache"

import { requireMembership } from "@/lib/auth/session"
import { createAdminClient } from "@/lib/supabase/admin"
import { createClient } from "@/lib/supabase/server"
import {
  EMPLOYEE_DOCUMENT_BUCKET,
  canManageEmployeeDocuments,
} from "@/lib/employee-documents/queries"
import type { EmployeeDocumentType } from "@/lib/supabase/database.types"

export type EmployeeDocumentActionState = { ok: boolean; error: string | null }

const allowedDocumentTypes: EmployeeDocumentType[] = [
  "employment_contract",
  "addendum",
  "annex",
  "personal_document",
  "certificate",
  "hr_file",
  "other",
]

const maxUploadBytes = 20 * 1024 * 1024

export async function uploadEmployeeDocument(
  _prev: EmployeeDocumentActionState,
  formData: FormData
): Promise<EmployeeDocumentActionState> {
  const session = await requireMembership()
  if (!canManageEmployeeDocuments(session.role)) {
    return { ok: false, error: "Tu rol no puede cargar documentos laborales." }
  }

  const profileId = readText(formData, "profile_id")
  const name = readText(formData, "name")
  const documentType = readEnum(formData, "document_type", allowedDocumentTypes, "other")
  const documentDate = readDate(formData, "document_date") ?? new Date().toISOString().slice(0, 10)
  const validFrom = readDate(formData, "valid_from")
  const validUntil = readDate(formData, "valid_until")
  const notes = readText(formData, "notes")
  const file = formData.get("file")

  if (!profileId) return { ok: false, error: "Empleado inválido." }
  if (!name) return { ok: false, error: "El nombre del documento es obligatorio." }
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: "Selecciona un archivo real para cargar." }
  }
  if (file.size > maxUploadBytes) {
    return { ok: false, error: "El archivo supera el límite de 20 MB." }
  }
  if (validFrom && validUntil && validUntil < validFrom) {
    return { ok: false, error: "La vigencia final no puede ser anterior a la inicial." }
  }

  const supabase = await createClient()
  const { data: employee, error: employeeError } = await supabase
    .from("organization_users")
    .select("profile_id")
    .eq("organization_id", session.organizationId)
    .eq("profile_id", profileId)
    .maybeSingle<{ profile_id: string }>()
  if (employeeError) return { ok: false, error: employeeError.message }
  if (!employee) return { ok: false, error: "El empleado no pertenece al tenant activo." }

  const admin = createAdminClient()
  const safeName = sanitizeFileName(file.name || "documento")
  const storagePath = `${session.organizationId}/${profileId}/${crypto.randomUUID()}-${safeName}`
  const upload = await admin.storage
    .from(EMPLOYEE_DOCUMENT_BUCKET)
    .upload(storagePath, file, {
      contentType: file.type || "application/octet-stream",
      upsert: false,
    })

  if (upload.error) return { ok: false, error: upload.error.message }

  const { error: insertError } = await supabase.from("employee_documents").insert({
    organization_id: session.organizationId,
    profile_id: profileId,
    document_type: documentType,
    name,
    document_date: documentDate,
    valid_from: validFrom,
    valid_until: validUntil,
    notes,
    bucket_id: EMPLOYEE_DOCUMENT_BUCKET,
    storage_path: storagePath,
    file_name: safeName,
    mime_type: file.type || null,
    file_size: file.size,
    uploaded_by: session.userId,
  })

  if (insertError) {
    await admin.storage.from(EMPLOYEE_DOCUMENT_BUCKET).remove([storagePath])
    return { ok: false, error: insertError.message }
  }

  revalidatePath(`/employees/${profileId}`)
  return { ok: true, error: null }
}

export async function deleteEmployeeDocument(formData: FormData): Promise<void> {
  const session = await requireMembership()
  if (!canManageEmployeeDocuments(session.role)) return

  const documentId = readText(formData, "document_id")
  const profileId = readText(formData, "profile_id")
  const storagePath = readText(formData, "storage_path")
  if (!documentId || !profileId || !storagePath) return

  const supabase = await createClient()
  const { error } = await supabase
    .from("employee_documents")
    .delete()
    .eq("organization_id", session.organizationId)
    .eq("id", documentId)

  if (!error) {
    const admin = createAdminClient()
    await admin.storage.from(EMPLOYEE_DOCUMENT_BUCKET).remove([storagePath])
  }

  revalidatePath(`/employees/${profileId}`)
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

function sanitizeFileName(name: string) {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 160) || "documento"
}
