import "server-only"

import { createClient } from "@/lib/supabase/server"
import { requireMembership } from "@/lib/auth/session"
import type {
  ContractType,
  EcuadorContractType,
  MaritalStatus,
  PaymentMethod,
  WorkModality,
} from "@/lib/supabase/database.types"

export type EmploymentStatus = "active" | "on_leave" | "suspended" | "terminated"
export type OrgRole = "owner" | "admin" | "hr_manager" | "manager" | "employee"

export type EmployeeRow = {
  profile_id: string
  organization_id: string
  role: OrgRole
  job_title: string | null
  employment_status: EmploymentStatus
  hire_date: string | null
  terminated_at: string | null
  manager_id: string | null
  department: { id: string; name: string } | null
  profile: {
    first_name: string | null
    last_name: string | null
    email: string
    avatar_url: string | null
  }
}

export type EmployeeWithManager = EmployeeRow & {
  manager: { profile_id: string; first_name: string | null; last_name: string | null } | null
  details: EmployeeDetails | null
  hrPrivate: EmployeeHrPrivate | null
  compensation: EmployeeCompensationSummary | null
}

export type EmployeeDetails = {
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

export type EmployeeHrPrivate = {
  hr_observations: string | null
}

export type EmployeeCompensationSummary = {
  base_salary_monthly: number
  contract_type: ContractType
  ecuador_contract_type: EcuadorContractType
  contract_starts_on: string | null
  contract_ends_on: string | null
}

export type EmployeeContractTypeOption = {
  code: EcuadorContractType
  label: string
}

export type EmployeeFilters = {
  q?: string
  role?: OrgRole | "all"
  departmentId?: string | "all"
  status?: EmploymentStatus | "all"
}

// -----------------------------------------------------------------------------
// listEmployees — lista miembros del tenant activo. RLS filtra por org.
// El filtro q se aplica en memoria para soportar búsqueda por nombre+email
// sin depender de views o full-text. Apto para orgs con hasta ~500 miembros.
// -----------------------------------------------------------------------------
export async function listEmployees(
  filters: EmployeeFilters = {}
): Promise<EmployeeWithManager[]> {
  await requireMembership()
  const supabase = await createClient()

  let query = supabase
    .from("organization_users")
    .select(
      `
      profile_id,
      organization_id,
      role,
      job_title,
      employment_status,
      hire_date,
      terminated_at,
      manager_id,
      department:departments!organization_users_department_id_fkey ( id, name ),
      profile:profiles!organization_users_profile_id_fkey (
        first_name, last_name, email, avatar_url
      )
    `
    )
    .order("created_at", { ascending: true })

  if (filters.role && filters.role !== "all") query = query.eq("role", filters.role)
  if (filters.status && filters.status !== "all") query = query.eq("employment_status", filters.status)
  if (filters.departmentId && filters.departmentId !== "all") {
    query = query.eq("department_id", filters.departmentId)
  }

  const { data, error } = await query.returns<EmployeeRow[]>()
  if (error) throw new Error(error.message)

  const rows = data ?? []

  // Resolver manager a partir del mismo set (evita N+1).
  const byId = new Map(rows.map((r) => [r.profile_id, r]))
  const withManager: EmployeeWithManager[] = rows.map((r) => ({
    ...r,
    manager: r.manager_id
      ? (() => {
          const m = byId.get(r.manager_id)
          if (!m) return null
          return {
            profile_id: m.profile_id,
            first_name: m.profile.first_name,
            last_name: m.profile.last_name,
          }
        })()
      : null,
    details: null,
    hrPrivate: null,
    compensation: null,
  }))

  const q = filters.q?.trim().toLowerCase()
  if (!q) return withManager

  return withManager.filter((r) => {
    const name = `${r.profile.first_name ?? ""} ${r.profile.last_name ?? ""}`.toLowerCase()
    return (
      name.includes(q) ||
      r.profile.email.toLowerCase().includes(q) ||
      (r.job_title ?? "").toLowerCase().includes(q)
    )
  })
}

// -----------------------------------------------------------------------------
// listDepartments — para el filtro por departamento.
// -----------------------------------------------------------------------------
export async function listDepartments(): Promise<{ id: string; name: string }[]> {
  await requireMembership()
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("departments")
    .select("id, name")
    .order("name", { ascending: true })
  if (error) throw new Error(error.message)
  return data ?? []
}

// -----------------------------------------------------------------------------
// getEmployee — ficha individual. RLS filtra por org, así que basta con
// profile_id. Resolvemos manager en una segunda query keyed por (org, id).
// -----------------------------------------------------------------------------
export async function getEmployee(profileId: string): Promise<EmployeeWithManager | null> {
  await requireMembership()
  const supabase = await createClient()

  const { data, error } = await supabase
    .from("organization_users")
    .select(
      `
      profile_id,
      organization_id,
      role,
      job_title,
      employment_status,
      hire_date,
      terminated_at,
      manager_id,
      department:departments!organization_users_department_id_fkey ( id, name ),
      profile:profiles!organization_users_profile_id_fkey (
        first_name, last_name, email, avatar_url
      )
    `
    )
    .eq("profile_id", profileId)
    .maybeSingle<EmployeeRow>()

  if (error) throw new Error(error.message)
  if (!data) return null

  let manager: EmployeeWithManager["manager"] = null
  if (data.manager_id) {
    const { data: m } = await supabase
      .from("organization_users")
      .select(
        "profile_id, profile:profiles!organization_users_profile_id_fkey ( first_name, last_name )"
      )
      .eq("profile_id", data.manager_id)
      .maybeSingle<{
        profile_id: string
        profile: { first_name: string | null; last_name: string | null } | null
      }>()
    if (m) {
      manager = {
        profile_id: m.profile_id,
        first_name: m.profile?.first_name ?? null,
        last_name: m.profile?.last_name ?? null,
      }
    }
  }

  const [detailsRes, hrRes, compensationRes] = await Promise.all([
    supabase
      .from("employee_details")
      .select(
        "identity_document, personal_phone, emergency_phone, personal_email, address, birth_date, nationality, marital_status, emergency_contact_name, emergency_contact_relationship, work_modality, payment_method, bank_name, bank_account_number"
      )
      .eq("organization_id", data.organization_id)
      .eq("profile_id", profileId)
      .maybeSingle<EmployeeDetails>(),
    supabase
      .from("employee_hr_private")
      .select("hr_observations")
      .eq("organization_id", data.organization_id)
      .eq("profile_id", profileId)
      .maybeSingle<EmployeeHrPrivate>(),
    supabase
      .from("employee_compensation")
      .select("base_salary_monthly, contract_type, ecuador_contract_type, contract_starts_on, contract_ends_on")
      .eq("organization_id", data.organization_id)
      .eq("profile_id", profileId)
      .maybeSingle<EmployeeCompensationSummary>(),
  ])

  if (detailsRes.error) throw new Error(detailsRes.error.message)
  if (hrRes.error) throw new Error(hrRes.error.message)
  if (compensationRes.error) throw new Error(compensationRes.error.message)

  return {
    ...data,
    manager,
    details: detailsRes.data ?? null,
    hrPrivate: hrRes.data ?? null,
    compensation: compensationRes.data ?? null,
  }
}

export async function listEmployeeContractTypes(): Promise<EmployeeContractTypeOption[]> {
  await requireMembership()
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("ecuador_contract_types")
    .select("code, label")
    .eq("active", true)
    .order("label", { ascending: true })
    .returns<EmployeeContractTypeOption[]>()
  if (error) throw new Error(error.message)
  return data ?? []
}
