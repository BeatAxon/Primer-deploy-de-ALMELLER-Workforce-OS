import "server-only"

import { createClient } from "@/lib/supabase/server"
import { requireMembership, type OrgRole } from "@/lib/auth/session"
import {
  calculatePayrollEntry,
  DEFAULT_OVERTIME_RULE,
  getMonthPeriod,
  sumWorkedHours,
  type PayrollCalculation,
  type PayrollPeriod,
} from "./domain.ts"
import type { EcuadorContractType, EmploymentStatus, WorkModality } from "@/lib/supabase/database.types"

export type ContractType = "full_time" | "part_time" | "contractor" | "intern"
export type PayrollRegime = "employee" | "contractor_invoice"

export type CompensationRow = {
  organization_id: string
  profile_id: string
  base_salary_monthly: number
  contract_type: ContractType
  weekly_hours: number
  currency: string
  fixed_bonus: number
  fixed_discount: number
  effective_from: string
  notes: string | null
  payroll_regime: PayrollRegime
  iess_applicable: boolean
  income_tax_withholding: number
  contractor_tax_withholding: number
  accrues_thirteenth: boolean
  accrues_fourteenth: boolean
  reserve_fund_monthly: boolean
  ecuador_contract_type: EcuadorContractType
  contract_starts_on: string | null
  contract_ends_on: string | null
  probation_enabled: boolean
  probation_ends_on: string | null
  supervisor_alert_days_before: number
  probation_alert_days_before: number
}

export type ContractTypeOption = {
  code: EcuadorContractType
  label: string
  category: "labor" | "sector" | "services"
  default_probation_days: number | null
  requires_end_date: boolean
}

export type PayrollEmployee = {
  profile_id: string
  organization_id: string
  role: OrgRole
  job_title: string | null
  employment_status: "active" | "on_leave" | "suspended" | "terminated"
  work_modality: WorkModality | null
  hire_date: string | null
  terminated_at: string | null
  manager_id: string | null
  department_id: string | null
  department: { id: string; name: string } | null
  profile: {
    first_name: string | null
    last_name: string | null
    email: string
    avatar_url: string | null
  }
}

export type PayrollRow = {
  employee: PayrollEmployee
  displayName: string
  compensation: CompensationRow | null
  calculation: PayrollCalculation
  needsCompensationSetup: boolean
  certificateAccessAllowed: boolean
}

export type PayrollSummary = {
  employees: number
  configuredEmployees: number
  workedHours: number
  overtimeHours: number
  baseSalary: number
  overtimeAmount: number
  fixedBonus: number
  fixedDiscount: number
  employerIessContribution: number
  netTotal: number
}

export type PayrollFilters = {
  period?: string | null
  departmentId?: string | null
  employeeId?: string | null
  status?: EmploymentStatus | "all" | null
}

export type PayrollDataset = {
  period: PayrollPeriod
  rows: PayrollRow[]
  summary: PayrollSummary
  departments: { id: string; name: string }[]
  visibleEmployees: { id: string; name: string }[]
  contractTypes: ContractTypeOption[]
  supervisorAlerts: PayrollSupervisorAlert[]
  canManage: boolean
  role: OrgRole
}

export type PayrollSupervisorAlert = {
  profileId: string
  employeeName: string
  kind: "probation" | "contract_expiry"
  message: string
  dueDate: string
  daysRemaining: number
}

type AttendanceLog = {
  profile_id: string
  clock_in: string | null
  clock_out: string | null
  break_minutes: number | null
  total_hours: number | null
}

type EmployeeDetailRow = {
  profile_id: string
  work_modality: WorkModality
}

type OvertimeRuleRow = {
  standard_weekly_hours: number
  supplementary_multiplier: number
  extraordinary_multiplier: number
  supplementary_monthly_cap_hours: number
  iess_employee_rate: number
  iess_employer_rate: number
  unified_basic_salary: number
}

const PAYROLL_ADMIN_ROLES: OrgRole[] = ["owner", "admin", "hr_manager"]

export function canManagePayroll(role: OrgRole): boolean {
  return PAYROLL_ADMIN_ROLES.includes(role)
}

export async function getPayrollData(filters: PayrollFilters = {}): Promise<PayrollDataset> {
  const session = await requireMembership()
  const supabase = await createClient()
  const period = getMonthPeriod(filters.period)
  const canManage = canManagePayroll(session.role)

  const [employeesResult, departmentsResult, ruleResult, contractTypes] = await Promise.all([
    supabase
      .from("organization_users")
      .select(
        `
        profile_id, organization_id, role, job_title, employment_status, hire_date, terminated_at,
        manager_id, department_id,
        department:departments!organization_users_department_id_fkey ( id, name ),
        profile:profiles!organization_users_profile_id_fkey (
          first_name, last_name, email, avatar_url
        )
      `
      )
      .eq("organization_id", session.organizationId)
      .order("created_at", { ascending: true })
      .returns<PayrollEmployee[]>(),
    supabase
      .from("departments")
      .select("id, name")
      .eq("organization_id", session.organizationId)
      .order("name", { ascending: true })
      .returns<{ id: string; name: string }[]>(),
    supabase
      .from("overtime_rules")
      .select("standard_weekly_hours, supplementary_multiplier, extraordinary_multiplier, supplementary_monthly_cap_hours, iess_employee_rate, iess_employer_rate, unified_basic_salary")
      .eq("organization_id", session.organizationId)
      .maybeSingle<OvertimeRuleRow>(),
    fetchContractTypes(),
  ])

  if (employeesResult.error) throw new Error(employeesResult.error.message)
  if (departmentsResult.error) throw new Error(departmentsResult.error.message)
  if (ruleResult.error) throw new Error(ruleResult.error.message)

  let employees = (employeesResult.data ?? []).map((employee) => ({ ...employee, work_modality: null }))
  if (session.role === "manager") {
    employees = employees.filter(
      (employee) => employee.profile_id === session.userId || employee.manager_id === session.userId
    )
  } else if (session.role === "employee") {
    employees = employees.filter((employee) => employee.profile_id === session.userId)
  }

  if (filters.status && filters.status !== "all") {
    employees = employees.filter((employee) => employee.employment_status === filters.status)
  } else if (filters.status !== "all") {
    employees = employees.filter((employee) => employee.employment_status !== "terminated")
  }

  if (filters.departmentId && filters.departmentId !== "all") {
    employees = employees.filter((employee) => employee.department_id === filters.departmentId)
  }
  if (filters.employeeId && filters.employeeId !== "all") {
    employees = employees.filter((employee) => employee.profile_id === filters.employeeId)
  }

  const ids = employees.map((employee) => employee.profile_id)
  const [compensationRows, attendanceRows, certificateAccessRows, detailRows] = await Promise.all([
    ids.length
      ? fetchCompensationRows(ids, session.organizationId)
      : Promise.resolve<CompensationRow[]>([]),
    ids.length
      ? fetchAttendanceRows(ids, session.organizationId, period.startDate, period.endDate)
      : Promise.resolve<AttendanceLog[]>([]),
    ids.length
      ? fetchCertificateAccessRows(ids, session.organizationId)
      : Promise.resolve<Array<{ profile_id: string }>>([]),
    ids.length
      ? fetchEmployeeDetailRows(ids, session.organizationId)
      : Promise.resolve<EmployeeDetailRow[]>([]),
  ])

  const compensationByProfile = new Map(compensationRows.map((row) => [row.profile_id, row]))
  const detailsByProfile = new Map(detailRows.map((row) => [row.profile_id, row]))
  const certificateAccess = new Set(certificateAccessRows.map((row) => row.profile_id))
  const logsByProfile = groupAttendance(attendanceRows)
  const overtimeRule = ruleResult.data
    ? {
        standardWeeklyHours: Number(ruleResult.data.standard_weekly_hours),
        supplementaryMultiplier: Number(ruleResult.data.supplementary_multiplier),
        extraordinaryMultiplier: Number(ruleResult.data.extraordinary_multiplier),
        supplementaryMonthlyCapHours: Number(ruleResult.data.supplementary_monthly_cap_hours),
        iessEmployeeRate: Number(ruleResult.data.iess_employee_rate),
        iessEmployerRate: Number(ruleResult.data.iess_employer_rate),
        unifiedBasicSalary: Number(ruleResult.data.unified_basic_salary),
      }
    : DEFAULT_OVERTIME_RULE

  const rows = employees.map((employee) => {
    const details = detailsByProfile.get(employee.profile_id)
    const employeeWithDetails = { ...employee, work_modality: details?.work_modality ?? null }
    const compensation = compensationByProfile.get(employee.profile_id) ?? null
    const workedHours = sumWorkedHours(logsByProfile.get(employee.profile_id) ?? [])
    const calculation = calculatePayrollEntry({
      period,
      workedHours,
      overtimeRule,
      compensation: {
        baseSalaryMonthly: Number(compensation?.base_salary_monthly ?? 0),
        weeklyHours: Number(compensation?.weekly_hours ?? overtimeRule.standardWeeklyHours),
        fixedBonus: Number(compensation?.fixed_bonus ?? 0),
        fixedDiscount: Number(compensation?.fixed_discount ?? 0),
        hireDate: employeeWithDetails.hire_date,
        terminatedAt: employeeWithDetails.terminated_at,
        payrollRegime: compensation?.payroll_regime ?? "employee",
        iessApplicable: compensation?.iess_applicable ?? true,
        incomeTaxWithholding: Number(compensation?.income_tax_withholding ?? 0),
        contractorTaxWithholding: Number(compensation?.contractor_tax_withholding ?? 0),
        accruesThirteenth: compensation?.accrues_thirteenth ?? true,
        accruesFourteenth: compensation?.accrues_fourteenth ?? true,
        reserveFundMonthly: compensation?.reserve_fund_monthly ?? false,
        contractStartsOn: compensation?.contract_starts_on ?? employeeWithDetails.hire_date,
        contractEndsOn: compensation?.contract_ends_on ?? null,
        probationEnabled: compensation?.probation_enabled ?? false,
        probationEndsOn: compensation?.probation_ends_on ?? null,
        supervisorAlertDaysBefore: Number(compensation?.supervisor_alert_days_before ?? 30),
        probationAlertDaysBefore: Number(compensation?.probation_alert_days_before ?? 7),
      },
    })

    return {
      employee: employeeWithDetails,
      displayName: getEmployeeName(employeeWithDetails),
      compensation,
      calculation,
      needsCompensationSetup: !compensation,
      certificateAccessAllowed: certificateAccess.has(employee.profile_id),
    }
  })

  return {
    period,
    rows,
    summary: summarizePayroll(rows),
    departments: departmentsResult.data ?? [],
    visibleEmployees: employees.map((employee) => ({
      id: employee.profile_id,
      name: getEmployeeName(employee),
    })),
    contractTypes,
    supervisorAlerts: buildSupervisorAlerts(rows, session.userId, session.role),
    canManage,
    role: session.role,
  }
}

async function fetchEmployeeDetailRows(ids: string[], organizationId: string): Promise<EmployeeDetailRow[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("employee_details")
    .select("profile_id, work_modality")
    .eq("organization_id", organizationId)
    .in("profile_id", ids)
    .returns<EmployeeDetailRow[]>()
  if (error) throw new Error(error.message)
  return data ?? []
}

export async function getPayrollEmployeeDetail(profileId: string, periodInput?: string | null) {
  const current = await getPayrollData({ period: periodInput, employeeId: profileId })
  const row = current.rows.find((entry) => entry.employee.profile_id === profileId)
  if (!row) return null

  const historyPeriods = buildHistoryPeriods(current.period.key, 6)
  const history = await Promise.all(
    historyPeriods.map(async (period) => {
      const dataset = await getPayrollData({ period, employeeId: profileId })
      return {
        period: dataset.period,
        row: dataset.rows[0] ?? null,
      }
    })
  )

  return {
    ...current,
    row,
    history,
  }
}

async function fetchCompensationRows(ids: string[], organizationId: string): Promise<CompensationRow[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("employee_compensation")
    .select("*")
    .eq("organization_id", organizationId)
    .in("profile_id", ids)
    .returns<CompensationRow[]>()
  if (error) throw new Error(error.message)
  return data ?? []
}

async function fetchAttendanceRows(
  ids: string[],
  organizationId: string,
  startDate: string,
  endDate: string
): Promise<AttendanceLog[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("attendance_logs")
    .select("profile_id, clock_in, clock_out, break_minutes, total_hours")
    .eq("organization_id", organizationId)
    .gte("work_date", startDate)
    .lte("work_date", endDate)
    .in("profile_id", ids)
    .returns<AttendanceLog[]>()
  if (error) throw new Error(error.message)
  return data ?? []
}

function groupAttendance(rows: AttendanceLog[]): Map<string, AttendanceLog[]> {
  const grouped = new Map<string, AttendanceLog[]>()
  for (const row of rows) {
    const list = grouped.get(row.profile_id) ?? []
    list.push(row)
    grouped.set(row.profile_id, list)
  }
  return grouped
}

async function fetchContractTypes(): Promise<ContractTypeOption[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("ecuador_contract_types")
    .select("code, label, category, default_probation_days, requires_end_date")
    .eq("active", true)
    .order("label", { ascending: true })
    .returns<ContractTypeOption[]>()
  if (error) throw new Error(error.message)
  return data ?? []
}

function buildSupervisorAlerts(
  rows: PayrollRow[],
  userId: string,
  role: OrgRole
): PayrollSupervisorAlert[] {
  const supervisorRows = role === "manager"
    ? rows.filter((row) => row.employee.manager_id === userId)
    : rows.filter((row) => row.employee.manager_id === userId)

  return supervisorRows.flatMap((row) => {
    const alerts: PayrollSupervisorAlert[] = []
    if (
      row.calculation.probationStatus.state === "due_soon" ||
      row.calculation.probationStatus.state === "expired"
    ) {
      alerts.push({
        profileId: row.employee.profile_id,
        employeeName: row.displayName,
        kind: "probation",
        message:
          row.calculation.probationStatus.state === "expired"
            ? "El período de prueba ya pasó."
            : "El período de prueba está por terminar.",
        dueDate: row.calculation.probationStatus.date ?? "",
        daysRemaining: row.calculation.probationStatus.daysRemaining ?? 0,
      })
    }
    if (
      row.calculation.contractExpiryStatus.state === "due_soon" ||
      row.calculation.contractExpiryStatus.state === "expired"
    ) {
      alerts.push({
        profileId: row.employee.profile_id,
        employeeName: row.displayName,
        kind: "contract_expiry",
        message:
          row.calculation.contractExpiryStatus.state === "expired"
            ? "El contrato ya venció."
            : "El contrato está por vencer.",
        dueDate: row.calculation.contractExpiryStatus.date ?? "",
        daysRemaining: row.calculation.contractExpiryStatus.daysRemaining ?? 0,
      })
    }
    return alerts
  })
}

export function getEmployeeName(employee: PayrollEmployee): string {
  const name = `${employee.profile.first_name ?? ""} ${employee.profile.last_name ?? ""}`.trim()
  return name || employee.profile.email
}

export function summarizePayroll(rows: PayrollRow[]): PayrollSummary {
  return rows.reduce<PayrollSummary>(
    (summary, row) => ({
      employees: summary.employees + 1,
      configuredEmployees: summary.configuredEmployees + (row.needsCompensationSetup ? 0 : 1),
      workedHours: round(summary.workedHours + row.calculation.workedHours),
      overtimeHours: round(summary.overtimeHours + row.calculation.overtimeHours),
      baseSalary: round(summary.baseSalary + row.calculation.baseSalaryProportional),
      overtimeAmount: round(summary.overtimeAmount + row.calculation.overtimeAmount),
      fixedBonus: round(summary.fixedBonus + row.calculation.fixedBonus),
      fixedDiscount: round(
        summary.fixedDiscount +
          row.calculation.fixedDiscount +
          row.calculation.employeeIessContribution +
          row.calculation.incomeTaxWithholding +
          row.calculation.contractorTaxWithholding
      ),
      employerIessContribution: round(summary.employerIessContribution + row.calculation.employerIessContribution),
      netTotal: round(summary.netTotal + row.calculation.netTotal),
    }),
    {
      employees: 0,
      configuredEmployees: 0,
      workedHours: 0,
      overtimeHours: 0,
      baseSalary: 0,
      overtimeAmount: 0,
      fixedBonus: 0,
      fixedDiscount: 0,
      employerIessContribution: 0,
      netTotal: 0,
    }
  )
}

async function fetchCertificateAccessRows(
  ids: string[],
  organizationId: string
): Promise<Array<{ profile_id: string }>> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("payroll_certificate_access")
    .select("profile_id")
    .eq("organization_id", organizationId)
    .eq("certificate_type", "internal_iess_contribution")
    .in("profile_id", ids)
    .returns<Array<{ profile_id: string }>>()
  if (error) throw new Error(error.message)
  return data ?? []
}

function buildHistoryPeriods(currentPeriod: string, count: number): string[] {
  const [year, month] = currentPeriod.split("-").map(Number)
  const periods: string[] = []
  for (let index = 0; index < count; index++) {
    const date = new Date(Date.UTC(year, month - 1 - index, 1))
    periods.push(`${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`)
  }
  return periods
}

function round(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}
