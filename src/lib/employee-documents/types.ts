import type { EmployeeDocumentType } from "@/lib/supabase/database.types"

export const EMPLOYEE_DOCUMENT_BUCKET = "employee-documents"

export type EmployeeDocument = {
  id: string
  organization_id: string
  profile_id: string
  document_type: EmployeeDocumentType
  name: string
  document_date: string
  valid_from: string | null
  valid_until: string | null
  notes: string | null
  bucket_id: string
  storage_path: string
  file_name: string
  mime_type: string | null
  file_size: number | null
  uploaded_by: string
  created_at: string
  uploader: { first_name: string | null; last_name: string | null; email: string } | null
}

export const documentTypeLabel: Record<EmployeeDocumentType, string> = {
  employment_contract: "Contrato laboral",
  addendum: "Adenda",
  annex: "Anexo",
  personal_document: "Documento personal",
  certificate: "Certificado",
  hr_file: "Archivo HR",
  other: "Otro",
}

export function canManageEmployeeDocuments(role: string) {
  return role === "owner" || role === "admin" || role === "hr_manager"
}
