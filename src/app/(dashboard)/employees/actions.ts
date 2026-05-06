"use server"

import { revalidatePath } from "next/cache"

import { requireMembership } from "@/lib/auth/session"
import { hasPermission } from "@/lib/access/enforce"
import { createAdminClient } from "@/lib/supabase/admin"
import { createClient } from "@/lib/supabase/server"
import type { EmploymentStatus, OrgRole } from "@/lib/employees/queries"
import type { ContractType, EcuadorContractType, MaritalStatus, PaymentMethod, WorkModality } from "@/lib/supabase/database.types"

export type EmployeeActionState = { ok: boolean; error: string | null }
export type CreateEmployeeState = {
  ok: boolean
  error: string | null
  profileId: string | null
  invitationSent: boolean
}

const allowedStatuses: EmploymentStatus[] = ["active", "on_leave", "suspended", "terminated"]
const allowedRoles: OrgRole[] = ["owner", "admin", "hr_manager", "manager", "employee"]
const allowedContractTypes: ContractType[] = ["full_time", "part_time", "contractor", "intern"]
const allowedWorkModalities: WorkModality[] = ["onsite", "remote", "hybrid", "field"]
const allowedMaritalStatuses: MaritalStatus[] = ["single", "married", "divorced", "widowed", "domestic_partnership", "other"]
const allowedPaymentMethods: PaymentMethod[] = ["bank_transfer", "cash", "check", "other"]

function canManageEmployees(role: string) {
  return role === "owner" || role === "admin" || role === "hr_manager"
}

function canAssignRole(actorRole: OrgRole, targetRole: OrgRole) {
  if (actorRole === "owner") return true
  if (actorRole === "admin") return targetRole !== "owner" && targetRole !== "admin"
  if (actorRole === "hr_manager") return targetRole === "manager" || targetRole === "employee"
  return false
}

export async function updateEmployee(
  _prev: EmployeeActionState,
  formData: FormData
): Promise<EmployeeActionState> {
  const session = await requireMembership()
  if (!canManageEmployees(session.role) || !(await hasPermission(session, "employees.update"))) {
    return { ok: false, error: "Tu rol no puede editar colaboradores." }
  }

  const profileId = String(formData.get("profile_id") ?? "")
  const firstName = String(formData.get("first_name") ?? "").trim() || null
  const lastName = String(formData.get("last_name") ?? "").trim() || null
  const jobTitle = String(formData.get("job_title") ?? "").trim() || null
  const departmentId = String(formData.get("department_id") ?? "") || null
  const employmentStatus = String(formData.get("employment_status") ?? "") as EmploymentStatus
  const hireDate = readDate(formData, "hire_date")
  const terminatedAt = readDate(formData, "terminated_at")
  const avatarUrl = readText(formData, "avatar_url")
  const baseSalary = readMoney(formData, "base_salary_monthly")
  const contractType = readEnum(formData, "contract_type", allowedContractTypes, "full_time")
  const ecuadorContractType = String(formData.get("ecuador_contract_type") ?? "indefinite") as EcuadorContractType
  const workModality = readEnum(formData, "work_modality", allowedWorkModalities, "onsite")
  const maritalStatus = readOptionalEnum(formData, "marital_status", allowedMaritalStatuses)
  const paymentMethod = readOptionalEnum(formData, "payment_method", allowedPaymentMethods)

  if (!profileId) return { ok: false, error: "Colaborador inválido." }
  if (!allowedStatuses.includes(employmentStatus)) {
    return { ok: false, error: "Estado laboral inválido." }
  }
  if (avatarUrl && !/^https?:\/\//i.test(avatarUrl)) {
    return { ok: false, error: "La URL de avatar debe comenzar con http(s)://" }
  }
  if (baseSalary < 0) {
    return { ok: false, error: "El salario base no puede ser negativo." }
  }

  const supabase = await createClient()
  const { error: profileError } = await supabase
    .from("profiles")
    .update({ first_name: firstName, last_name: lastName, avatar_url: avatarUrl })
    .eq("id", profileId)

  if (profileError) return { ok: false, error: profileError.message }

  const { error: memberError } = await supabase
    .from("organization_users")
    .update({
      job_title: jobTitle,
      department_id: departmentId,
      employment_status: employmentStatus,
      hire_date: hireDate,
      terminated_at: terminatedAt,
    })
    .eq("organization_id", session.organizationId)
    .eq("profile_id", profileId)

  if (memberError) return { ok: false, error: memberError.message }

  const { error: detailsError } = await supabase.from("employee_details").upsert(
    {
      organization_id: session.organizationId,
      profile_id: profileId,
      identity_document: readText(formData, "identity_document"),
      personal_phone: readText(formData, "personal_phone"),
      emergency_phone: readText(formData, "emergency_phone"),
      personal_email: readText(formData, "personal_email"),
      address: readText(formData, "address"),
      birth_date: readDate(formData, "birth_date"),
      nationality: readText(formData, "nationality"),
      marital_status: maritalStatus,
      emergency_contact_name: readText(formData, "emergency_contact_name"),
      emergency_contact_relationship: readText(formData, "emergency_contact_relationship"),
      work_modality: workModality,
      payment_method: paymentMethod,
      bank_name: readText(formData, "bank_name"),
      bank_account_number: readText(formData, "bank_account_number"),
    },
    { onConflict: "organization_id,profile_id" }
  )
  if (detailsError) return { ok: false, error: detailsError.message }

  const { error: hrError } = await supabase.from("employee_hr_private").upsert(
    {
      organization_id: session.organizationId,
      profile_id: profileId,
      hr_observations: readText(formData, "hr_observations"),
    },
    { onConflict: "organization_id,profile_id" }
  )
  if (hrError) return { ok: false, error: hrError.message }

  const { error: compensationError } = await supabase.from("employee_compensation").upsert(
    {
      organization_id: session.organizationId,
      profile_id: profileId,
      base_salary_monthly: baseSalary,
      contract_type: contractType,
      ecuador_contract_type: ecuadorContractType,
      weekly_hours: contractType === "part_time" ? 20 : 40,
      effective_from: hireDate ?? new Date().toISOString().slice(0, 10),
      contract_starts_on: hireDate,
      contract_ends_on: terminatedAt,
    },
    { onConflict: "organization_id,profile_id" }
  )
  if (compensationError) return { ok: false, error: compensationError.message }

  revalidatePath("/employees")
  revalidatePath(`/employees/${profileId}`)
  revalidatePath("/payroll")
  return { ok: true, error: null }
}

export async function createEmployee(
  _prev: CreateEmployeeState,
  formData: FormData
): Promise<CreateEmployeeState> {
  const session = await requireMembership()
  if (!canManageEmployees(session.role) || !(await hasPermission(session, "employees.create"))) {
    return { ok: false, error: "Tu rol no puede crear colaboradores.", profileId: null, invitationSent: false }
  }

  const firstName = String(formData.get("first_name") ?? "").trim()
  const lastName = String(formData.get("last_name") ?? "").trim()
  const email = String(formData.get("email") ?? "").trim().toLowerCase()
  const role = String(formData.get("role") ?? "employee") as OrgRole
  const departmentId = String(formData.get("department_id") ?? "") || null
  const jobTitle = String(formData.get("job_title") ?? "").trim() || null
  const hireDate = String(formData.get("hire_date") ?? "").trim() || null
  const terminatedAt = readDate(formData, "terminated_at")
  const managerId = String(formData.get("manager_id") ?? "") || null
  const employmentStatus = String(formData.get("employment_status") ?? "active") as EmploymentStatus
  const baseSalary = readMoney(formData, "base_salary_monthly")
  const contractType = readEnum(formData, "contract_type", allowedContractTypes, "full_time")
  const ecuadorContractType = String(formData.get("ecuador_contract_type") ?? "indefinite") as EcuadorContractType
  const workModality = readEnum(formData, "work_modality", allowedWorkModalities, "onsite")
  const maritalStatus = readOptionalEnum(formData, "marital_status", allowedMaritalStatuses)
  const paymentMethod = readOptionalEnum(formData, "payment_method", allowedPaymentMethods)
  const avatarUrl = readText(formData, "avatar_url")
  const personalEmail = readText(formData, "personal_email")
  const birthDate = readDate(formData, "birth_date")

  if (!firstName || !lastName) {
    return { ok: false, error: "Nombres y apellidos son obligatorios.", profileId: null, invitationSent: false }
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "Ingresa un email institucional válido.", profileId: null, invitationSent: false }
  }
  if (!allowedRoles.includes(role)) {
    return { ok: false, error: "Rol inválido.", profileId: null, invitationSent: false }
  }
  if (!canAssignRole(session.role, role)) {
    return { ok: false, error: "Tu rol no puede asignar ese nivel de acceso.", profileId: null, invitationSent: false }
  }
  if (!allowedStatuses.includes(employmentStatus)) {
    return { ok: false, error: "Estado laboral inválido.", profileId: null, invitationSent: false }
  }
  if (!jobTitle) {
    return { ok: false, error: "El cargo es obligatorio para crear el expediente laboral.", profileId: null, invitationSent: false }
  }
  if (!hireDate) {
    return { ok: false, error: "La fecha de ingreso es obligatoria.", profileId: null, invitationSent: false }
  }
  if (terminatedAt && terminatedAt < hireDate) {
    return { ok: false, error: "La fecha de salida no puede ser anterior a la fecha de ingreso.", profileId: null, invitationSent: false }
  }
  if (personalEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(personalEmail)) {
    return { ok: false, error: "Ingresa un email personal válido.", profileId: null, invitationSent: false }
  }
  if (birthDate && birthDate > new Date().toISOString().slice(0, 10)) {
    return { ok: false, error: "La fecha de nacimiento no puede estar en el futuro.", profileId: null, invitationSent: false }
  }
  if (baseSalary < 0) {
    return { ok: false, error: "El salario base no puede ser negativo.", profileId: null, invitationSent: false }
  }
  if (avatarUrl && !/^https?:\/\//i.test(avatarUrl)) {
    return { ok: false, error: "La URL de avatar debe comenzar con http(s)://", profileId: null, invitationSent: false }
  }

  const admin = createAdminClient()
  const authResult = await inviteOrFindAuthUser(admin, {
    email,
    firstName,
    lastName,
  })
  if (!authResult.userId) {
    return { ok: false, error: authResult.error ?? "No se pudo crear/invitar el usuario.", profileId: null, invitationSent: false }
  }

  const profileId = authResult.userId
  const { error: profileError } = await admin.from("profiles").upsert(
    {
      id: profileId,
      email,
      first_name: firstName,
      last_name: lastName,
      avatar_url: avatarUrl,
      current_organization_id: session.organizationId,
    },
    { onConflict: "id" }
  )
  if (profileError) {
    return { ok: false, error: profileError.message, profileId: null, invitationSent: authResult.invitationSent }
  }

  const { error: memberError } = await admin.from("organization_users").upsert(
    {
      organization_id: session.organizationId,
      profile_id: profileId,
      role,
      department_id: departmentId,
      manager_id: managerId,
      job_title: jobTitle,
      employment_status: employmentStatus,
      hire_date: hireDate,
      terminated_at: terminatedAt,
    },
    { onConflict: "organization_id,profile_id" }
  )
  if (memberError) {
    return { ok: false, error: memberError.message, profileId: null, invitationSent: authResult.invitationSent }
  }

  const { error: detailsError } = await admin.from("employee_details").upsert(
    {
      organization_id: session.organizationId,
      profile_id: profileId,
      identity_document: readText(formData, "identity_document"),
      personal_phone: readText(formData, "personal_phone"),
      emergency_phone: readText(formData, "emergency_phone"),
      personal_email: personalEmail,
      address: readText(formData, "address"),
      birth_date: birthDate,
      nationality: readText(formData, "nationality"),
      marital_status: maritalStatus,
      emergency_contact_name: readText(formData, "emergency_contact_name"),
      emergency_contact_relationship: readText(formData, "emergency_contact_relationship"),
      work_modality: workModality,
      payment_method: paymentMethod,
      bank_name: readText(formData, "bank_name"),
      bank_account_number: readText(formData, "bank_account_number"),
    },
    { onConflict: "organization_id,profile_id" }
  )
  if (detailsError) {
    return { ok: false, error: detailsError.message, profileId: null, invitationSent: authResult.invitationSent }
  }

  const { error: hrError } = await admin.from("employee_hr_private").upsert(
    {
      organization_id: session.organizationId,
      profile_id: profileId,
      hr_observations: readText(formData, "hr_observations"),
    },
    { onConflict: "organization_id,profile_id" }
  )
  if (hrError) {
    return { ok: false, error: hrError.message, profileId: null, invitationSent: authResult.invitationSent }
  }

  const { error: compensationError } = await admin.from("employee_compensation").upsert(
    {
      organization_id: session.organizationId,
      profile_id: profileId,
      base_salary_monthly: baseSalary,
      contract_type: contractType,
      weekly_hours: contractType === "part_time" ? 20 : 40,
      fixed_bonus: 0,
      fixed_discount: 0,
      effective_from: hireDate ?? new Date().toISOString().slice(0, 10),
      contract_starts_on: hireDate,
      contract_ends_on: terminatedAt,
      ecuador_contract_type: ecuadorContractType,
    },
    { onConflict: "organization_id,profile_id" }
  )
  if (compensationError) {
    return { ok: false, error: compensationError.message, profileId: null, invitationSent: authResult.invitationSent }
  }

  revalidatePath("/employees")
  revalidatePath(`/employees/${profileId}`)
  return { ok: true, error: null, profileId, invitationSent: authResult.invitationSent }
}

async function inviteOrFindAuthUser(
  admin: ReturnType<typeof createAdminClient>,
  input: { email: string; firstName: string; lastName: string }
): Promise<{ userId: string | null; invitationSent: boolean; error: string | null }> {
  const redirectTo = process.env.NEXT_PUBLIC_SITE_URL
    ? `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback`
    : undefined

  const invited = await admin.auth.admin.inviteUserByEmail(input.email, {
    data: {
      first_name: input.firstName,
      last_name: input.lastName,
    },
    redirectTo,
  })

  if (invited.data.user?.id) {
    return { userId: invited.data.user.id, invitationSent: true, error: null }
  }

  const existing = await findAuthUserByEmail(admin, input.email)
  if (existing.userId) {
    return { userId: existing.userId, invitationSent: false, error: null }
  }

  return { userId: null, invitationSent: false, error: invited.error?.message ?? existing.error }
}

async function findAuthUserByEmail(
  admin: ReturnType<typeof createAdminClient>,
  email: string
): Promise<{ userId: string | null; error: string | null }> {
  for (let page = 1; page <= 10; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 100 })
    if (error) return { userId: null, error: error.message }
    const found = data.users.find((user) => user.email?.toLowerCase() === email)
    if (found) return { userId: found.id, error: null }
    if (data.users.length < 100) break
  }
  return { userId: null, error: "El email no pudo invitarse y no apareció en Auth." }
}

function readMoney(formData: FormData, key: string): number {
  const value = Number(String(formData.get(key) ?? "0").replace(",", "."))
  return Number.isFinite(value) ? Math.round(value * 100) / 100 : 0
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
