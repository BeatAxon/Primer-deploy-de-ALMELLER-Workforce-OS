import "server-only"

import { requireMembership } from "@/lib/auth/session"
import { createClient } from "@/lib/supabase/server"
import type { EmployeeDocument } from "./types"
export { canManageEmployeeDocuments, documentTypeLabel, EMPLOYEE_DOCUMENT_BUCKET } from "./types"

export async function listEmployeeDocuments(profileId: string): Promise<EmployeeDocument[]> {
  await requireMembership()
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("employee_documents")
    .select(
      `
      id, organization_id, profile_id, document_type, name, document_date,
      valid_from, valid_until, notes, bucket_id, storage_path, file_name,
      mime_type, file_size, uploaded_by, created_at,
      uploader:profiles!employee_documents_uploaded_by_fkey ( first_name, last_name, email )
    `
    )
    .eq("profile_id", profileId)
    .order("document_date", { ascending: false })
    .order("created_at", { ascending: false })
    .returns<EmployeeDocument[]>()

  if (error) throw new Error(error.message)
  return data ?? []
}

export async function getEmployeeDocument(documentId: string): Promise<EmployeeDocument | null> {
  await requireMembership()
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("employee_documents")
    .select(
      `
      id, organization_id, profile_id, document_type, name, document_date,
      valid_from, valid_until, notes, bucket_id, storage_path, file_name,
      mime_type, file_size, uploaded_by, created_at,
      uploader:profiles!employee_documents_uploaded_by_fkey ( first_name, last_name, email )
    `
    )
    .eq("id", documentId)
    .maybeSingle<EmployeeDocument>()

  if (error) throw new Error(error.message)
  return data ?? null
}
