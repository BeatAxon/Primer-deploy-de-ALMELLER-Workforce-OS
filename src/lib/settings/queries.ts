import "server-only"

import { requireMembership } from "@/lib/auth/session"
import { createClient } from "@/lib/supabase/server"
import type { MaritalStatus, PaymentMethod, WorkModality } from "@/lib/supabase/database.types"

export type SettingsProfile = {
  first_name: string | null
  last_name: string | null
  email: string
  avatar_url: string | null
}

export type SettingsEmployeeDetails = {
  identity_document: string | null
  personal_phone: string | null
  emergency_phone: string | null
  personal_email: string | null
  address: string | null
  birth_date: string | null
  nationality: string | null
  marital_status: MaritalStatus | null
  emergency_contact_name: string | null
  emergency_contact_relationship: string | null
  work_modality: WorkModality
  payment_method: PaymentMethod | null
  bank_name: string | null
  bank_account_number: string | null
}

export type SettingsOrganization = {
  id: string
  name: string
  slug: string | null
  domain: string | null
  plan: "trial" | "pro" | "enterprise"
}

export async function getSettingsData(): Promise<{
  profile: SettingsProfile
  employeeDetails: SettingsEmployeeDetails | null
  organization: SettingsOrganization | null
  canEditOrganization: boolean
}> {
  const session = await requireMembership()
  const supabase = await createClient()

  const [profileRes, detailsRes, orgRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("first_name, last_name, email, avatar_url")
      .eq("id", session.userId)
      .single<SettingsProfile>(),
    supabase
      .from("employee_details")
      .select("identity_document, personal_phone, emergency_phone, personal_email, address, birth_date, nationality, marital_status, emergency_contact_name, emergency_contact_relationship, work_modality, payment_method, bank_name, bank_account_number")
      .eq("organization_id", session.organizationId)
      .eq("profile_id", session.userId)
      .maybeSingle<SettingsEmployeeDetails>(),
    session.organizationId
      ? supabase
          .from("organizations")
          .select("id, name, slug, domain, plan")
          .eq("id", session.organizationId)
          .maybeSingle<SettingsOrganization>()
      : Promise.resolve({ data: null, error: null }),
  ])

  if (profileRes.error) throw new Error(profileRes.error.message)
  if (detailsRes.error) throw new Error(detailsRes.error.message)
  if (orgRes.error) throw new Error(orgRes.error.message)

  return {
    profile: profileRes.data,
    employeeDetails: detailsRes.data,
    organization: orgRes.data,
    canEditOrganization: session.role === "owner" || session.role === "admin",
  }
}
