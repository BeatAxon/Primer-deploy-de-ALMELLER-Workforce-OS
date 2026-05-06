"use server"

import { revalidatePath } from "next/cache"

import { requireMembership } from "@/lib/auth/session"
import { createClient } from "@/lib/supabase/server"
import { canManagePayroll, type ContractType, type PayrollRegime } from "@/lib/payroll/queries"
import type { EcuadorContractType, WorkModality } from "@/lib/supabase/database.types"

export type PayrollActionState = {
  ok: boolean
  message: string
}

const contractTypes: ContractType[] = ["full_time", "part_time", "contractor", "intern"]
const payrollRegimes: PayrollRegime[] = ["employee", "contractor_invoice"]
const workModalities: WorkModality[] = ["onsite", "remote", "hybrid", "field"]

export async function upsertCompensation(
  _previousState: PayrollActionState,
  formData: FormData
): Promise<PayrollActionState> {
  const session = await requireMembership()
  if (!canManagePayroll(session.role)) {
    return { ok: false, message: "No tienes permisos para gestionar nómina." }
  }

  const profileId = String(formData.get("profile_id") ?? "")
  const contractType = String(formData.get("contract_type") ?? "full_time") as ContractType
  const payrollRegime = String(formData.get("payroll_regime") ?? "employee") as PayrollRegime
  const ecuadorContractType = String(formData.get("ecuador_contract_type") ?? "indefinite") as EcuadorContractType
  const workModality = String(formData.get("work_modality") ?? "onsite") as WorkModality
  if (!profileId) return { ok: false, message: "Selecciona un colaborador válido." }
  if (!contractTypes.includes(contractType)) {
    return { ok: false, message: "Tipo de contrato inválido." }
  }
  if (!payrollRegimes.includes(payrollRegime)) {
    return { ok: false, message: "Régimen de pago inválido." }
  }
  if (!workModalities.includes(workModality)) {
    return { ok: false, message: "Modalidad laboral inválida." }
  }

  const baseSalary = readMoney(formData, "base_salary_monthly")
  const weeklyHours = readNumber(formData, "weekly_hours")
  const fixedBonus = readMoney(formData, "fixed_bonus")
  const fixedDiscount = readMoney(formData, "fixed_discount")
  const incomeTaxWithholding = readMoney(formData, "income_tax_withholding")
  const contractorTaxWithholding = readMoney(formData, "contractor_tax_withholding")
  const effectiveFrom = String(formData.get("effective_from") ?? "").trim()
  const contractStartsOn = String(formData.get("contract_starts_on") ?? "").trim()
  const contractEndsOn = String(formData.get("contract_ends_on") ?? "").trim()
  const probationEndsOn = String(formData.get("probation_ends_on") ?? "").trim()
  const supervisorAlertDaysBefore = Math.max(1, Math.min(120, Math.round(readNumber(formData, "supervisor_alert_days_before") || 30)))
  const probationAlertDaysBefore = Math.max(1, Math.min(60, Math.round(readNumber(formData, "probation_alert_days_before") || 7)))
  const notes = String(formData.get("notes") ?? "").trim()
  const iessApplicable = formData.get("iess_applicable") === "on" && payrollRegime === "employee"
  const accruesThirteenth = formData.get("accrues_thirteenth") === "on" && payrollRegime === "employee"
  const accruesFourteenth = formData.get("accrues_fourteenth") === "on" && payrollRegime === "employee"
  const reserveFundMonthly = formData.get("reserve_fund_monthly") === "on" && payrollRegime === "employee"
  const probationEnabled = formData.get("probation_enabled") === "on"
  const certificateAccess = formData.get("certificate_access") === "on"

  if (baseSalary < 0 || fixedBonus < 0 || fixedDiscount < 0 || incomeTaxWithholding < 0 || contractorTaxWithholding < 0) {
    return { ok: false, message: "Los valores monetarios no pueden ser negativos." }
  }
  if (weeklyHours <= 0 || weeklyHours > 80) {
    return { ok: false, message: "La jornada semanal debe estar entre 1 y 80 horas." }
  }
  if (contractEndsOn && contractStartsOn && contractEndsOn < contractStartsOn) {
    return { ok: false, message: "El fin de contrato no puede ser anterior al inicio." }
  }
  if (probationEndsOn && contractStartsOn && probationEndsOn < contractStartsOn) {
    return { ok: false, message: "El fin de prueba no puede ser anterior al inicio del contrato." }
  }

  const supabase = await createClient()
  const { error } = await supabase.from("employee_compensation").upsert(
    {
      organization_id: session.organizationId,
      profile_id: profileId,
      base_salary_monthly: baseSalary,
      contract_type: contractType,
      weekly_hours: weeklyHours,
      fixed_bonus: fixedBonus,
      fixed_discount: fixedDiscount,
      payroll_regime: payrollRegime,
      iess_applicable: iessApplicable,
      income_tax_withholding: payrollRegime === "employee" ? incomeTaxWithholding : 0,
      contractor_tax_withholding: payrollRegime === "contractor_invoice" ? contractorTaxWithholding : 0,
      accrues_thirteenth: accruesThirteenth,
      accrues_fourteenth: accruesFourteenth,
      reserve_fund_monthly: reserveFundMonthly,
      ecuador_contract_type: ecuadorContractType,
      contract_starts_on: contractStartsOn || null,
      contract_ends_on: contractEndsOn || null,
      probation_enabled: probationEnabled,
      probation_ends_on: probationEnabled ? probationEndsOn || null : null,
      supervisor_alert_days_before: supervisorAlertDaysBefore,
      probation_alert_days_before: probationAlertDaysBefore,
      effective_from: effectiveFrom || new Date().toISOString().slice(0, 10),
      notes: notes || null,
    },
    { onConflict: "organization_id,profile_id" }
  )

  if (error) return { ok: false, message: error.message }

  const { error: detailsError } = await supabase.from("employee_details").upsert(
    {
      organization_id: session.organizationId,
      profile_id: profileId,
      work_modality: workModality,
    },
    { onConflict: "organization_id,profile_id" }
  )
  if (detailsError) return { ok: false, message: detailsError.message }

  if (certificateAccess) {
    const { error: certError } = await supabase.from("payroll_certificate_access").upsert(
      {
        organization_id: session.organizationId,
        profile_id: profileId,
        certificate_type: "internal_iess_contribution",
        granted_by: session.userId,
      },
      { onConflict: "organization_id,profile_id,certificate_type" }
    )
    if (certError) return { ok: false, message: certError.message }
  } else {
    const { error: certError } = await supabase
      .from("payroll_certificate_access")
      .delete()
      .eq("organization_id", session.organizationId)
      .eq("profile_id", profileId)
      .eq("certificate_type", "internal_iess_contribution")
    if (certError) return { ok: false, message: certError.message }
  }

  revalidatePath("/payroll")
  revalidatePath(`/payroll/${profileId}`)
  return { ok: true, message: "Datos salariales guardados." }
}

function readMoney(formData: FormData, key: string): number {
  return Math.round(readNumber(formData, key) * 100) / 100
}

function readNumber(formData: FormData, key: string): number {
  const value = Number(String(formData.get(key) ?? "0").replace(",", "."))
  return Number.isFinite(value) ? value : 0
}
