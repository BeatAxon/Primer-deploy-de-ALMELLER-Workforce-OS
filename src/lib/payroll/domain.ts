export type PayrollPeriod = {
  key: string
  startDate: string
  endDate: string
  daysInMonth: number
}

export type PayrollAttendanceLog = {
  clock_in: string | null
  clock_out: string | null
  break_minutes: number | null
  total_hours: number | null
}

export type PayrollCompensationInput = {
  baseSalaryMonthly: number
  weeklyHours: number
  fixedBonus: number
  fixedDiscount: number
  hireDate: string | null
  terminatedAt?: string | null
  payrollRegime?: "employee" | "contractor_invoice"
  iessApplicable?: boolean
  incomeTaxWithholding?: number
  contractorTaxWithholding?: number
  accruesThirteenth?: boolean
  accruesFourteenth?: boolean
  reserveFundMonthly?: boolean
  contractStartsOn?: string | null
  contractEndsOn?: string | null
  probationEnabled?: boolean
  probationEndsOn?: string | null
  supervisorAlertDaysBefore?: number
  probationAlertDaysBefore?: number
}

export type PayrollOvertimeRuleInput = {
  standardWeeklyHours: number
  supplementaryMultiplier: number
  extraordinaryMultiplier: number
  supplementaryMonthlyCapHours: number
  iessEmployeeRate?: number
  iessEmployerRate?: number
  unifiedBasicSalary?: number
}

export type PayrollCalculation = {
  activeDays: number
  prorationFactor: number
  expectedHours: number
  workedHours: number
  hourlyRate: number
  overtimeHours: number
  supplementaryOvertimeHours: number
  extraordinaryOvertimeHours: number
  baseSalaryProportional: number
  supplementaryOvertimeAmount: number
  extraordinaryOvertimeAmount: number
  overtimeAmount: number
  iessBase: number
  employeeIessContribution: number
  employerIessContribution: number
  thirteenthAccrual: number
  fourteenthAccrual: number
  reserveFundAmount: number
  incomeTaxWithholding: number
  contractorTaxWithholding: number
  fixedBonus: number
  fixedDiscount: number
  netTotal: number
  probationStatus: ContractMilestoneStatus
  contractExpiryStatus: ContractMilestoneStatus
}

export type ContractMilestoneStatus = {
  state: "none" | "active" | "due_soon" | "passed" | "expired"
  daysRemaining: number | null
  date: string | null
}

export const DEFAULT_OVERTIME_RULE: PayrollOvertimeRuleInput = {
  standardWeeklyHours: 40,
  supplementaryMultiplier: 1.5,
  extraordinaryMultiplier: 2,
  supplementaryMonthlyCapHours: 8,
  iessEmployeeRate: 0.0945,
  iessEmployerRate: 0.1115,
  unifiedBasicSalary: 482,
}

export function normalizePayrollPeriod(input?: string | null): string {
  if (input && /^\d{4}-\d{2}$/.test(input)) return input
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
}

export function getMonthPeriod(input?: string | null): PayrollPeriod {
  const key = normalizePayrollPeriod(input)
  const [year, month] = key.split("-").map(Number)
  const start = new Date(Date.UTC(year, month - 1, 1))
  const end = new Date(Date.UTC(year, month, 0))

  return {
    key,
    startDate: start.toISOString().slice(0, 10),
    endDate: end.toISOString().slice(0, 10),
    daysInMonth: end.getUTCDate(),
  }
}

export function sumWorkedHours(logs: PayrollAttendanceLog[]): number {
  return roundHours(
    logs.reduce((total, log) => {
      if (typeof log.total_hours === "number") return total + Math.max(0, log.total_hours)
      if (!log.clock_in || !log.clock_out) return total

      const minutes = Math.max(
        0,
        Math.floor((new Date(log.clock_out).getTime() - new Date(log.clock_in).getTime()) / 60000) -
          Math.max(0, log.break_minutes ?? 0)
      )
      return total + minutes / 60
    }, 0)
  )
}

export function calculatePayrollEntry(input: {
  period: PayrollPeriod
  compensation: PayrollCompensationInput
  workedHours: number
  overtimeRule?: PayrollOvertimeRuleInput | null
}): PayrollCalculation {
  const rule = input.overtimeRule ?? DEFAULT_OVERTIME_RULE
  const baseSalaryMonthly = Math.max(0, input.compensation.baseSalaryMonthly)
  const weeklyHours = Math.max(1, input.compensation.weeklyHours || rule.standardWeeklyHours)
  const activeDays = countActiveDays(input.period, input.compensation.hireDate, input.compensation.terminatedAt)
  const prorationFactor = activeDays / input.period.daysInMonth
  const expectedMonthlyHours = (weeklyHours * 52) / 12
  const expectedHours = roundHours(expectedMonthlyHours * prorationFactor)
  const workedHours = roundHours(Math.max(0, input.workedHours))
  const overtimeHours = roundHours(Math.max(0, workedHours - expectedHours))
  const supplementaryOvertimeHours = roundHours(
    Math.min(overtimeHours, Math.max(0, rule.supplementaryMonthlyCapHours))
  )
  const extraordinaryOvertimeHours = roundHours(Math.max(0, overtimeHours - supplementaryOvertimeHours))
  const hourlyRate = expectedMonthlyHours > 0 ? baseSalaryMonthly / expectedMonthlyHours : 0
  const baseSalaryProportional = roundMoney(baseSalaryMonthly * prorationFactor)
  const supplementaryOvertimeAmount = roundMoney(
    supplementaryOvertimeHours * hourlyRate * Math.max(1, rule.supplementaryMultiplier)
  )
  const extraordinaryOvertimeAmount = roundMoney(
    extraordinaryOvertimeHours * hourlyRate * Math.max(1, rule.extraordinaryMultiplier)
  )
  const overtimeAmount = roundMoney(supplementaryOvertimeAmount + extraordinaryOvertimeAmount)
  const fixedBonus = roundMoney(Math.max(0, input.compensation.fixedBonus))
  const fixedDiscount = roundMoney(Math.max(0, input.compensation.fixedDiscount))
  const payrollRegime = input.compensation.payrollRegime ?? "employee"
  const isEmployee = payrollRegime === "employee"
  const taxableLaborIncome = roundMoney(baseSalaryProportional + overtimeAmount + fixedBonus)
  const iessBase = isEmployee && input.compensation.iessApplicable !== false ? taxableLaborIncome : 0
  const employeeIessContribution = roundMoney(iessBase * (rule.iessEmployeeRate ?? DEFAULT_OVERTIME_RULE.iessEmployeeRate ?? 0))
  const employerIessContribution = roundMoney(iessBase * (rule.iessEmployerRate ?? DEFAULT_OVERTIME_RULE.iessEmployerRate ?? 0))
  const thirteenthAccrual = isEmployee && input.compensation.accruesThirteenth !== false
    ? roundMoney((baseSalaryProportional + overtimeAmount) / 12)
    : 0
  const fourteenthAccrual = isEmployee && input.compensation.accruesFourteenth !== false
    ? roundMoney(((rule.unifiedBasicSalary ?? DEFAULT_OVERTIME_RULE.unifiedBasicSalary ?? 0) / 12) * prorationFactor)
    : 0
  const reserveFundAmount = isEmployee && input.compensation.reserveFundMonthly
    ? roundMoney(baseSalaryProportional / 12)
    : 0
  const incomeTaxWithholding = isEmployee ? roundMoney(Math.max(0, input.compensation.incomeTaxWithholding ?? 0)) : 0
  const contractorTaxWithholding = payrollRegime === "contractor_invoice"
    ? roundMoney(Math.max(0, input.compensation.contractorTaxWithholding ?? 0))
    : 0

  return {
    activeDays,
    prorationFactor: roundRatio(prorationFactor),
    expectedHours,
    workedHours,
    hourlyRate: roundMoney(hourlyRate),
    overtimeHours,
    supplementaryOvertimeHours,
    extraordinaryOvertimeHours,
    baseSalaryProportional,
    supplementaryOvertimeAmount,
    extraordinaryOvertimeAmount,
    overtimeAmount,
    iessBase,
    employeeIessContribution,
    employerIessContribution,
    thirteenthAccrual,
    fourteenthAccrual,
    reserveFundAmount,
    incomeTaxWithholding,
    contractorTaxWithholding,
    fixedBonus,
    fixedDiscount,
    netTotal: roundMoney(
      baseSalaryProportional +
        fixedBonus +
        overtimeAmount +
        reserveFundAmount -
        fixedDiscount -
        employeeIessContribution -
        incomeTaxWithholding -
        contractorTaxWithholding
    ),
    probationStatus: getMilestoneStatus(
      input.compensation.probationEnabled ? input.compensation.probationEndsOn : null,
      input.compensation.probationAlertDaysBefore ?? 7
    ),
    contractExpiryStatus: getMilestoneStatus(
      input.compensation.contractEndsOn,
      input.compensation.supervisorAlertDaysBefore ?? 30
    ),
  }
}

export function getMilestoneStatus(date: string | null | undefined, dueSoonDays: number): ContractMilestoneStatus {
  if (!date) return { state: "none", daysRemaining: null, date: null }
  const today = parseISODate(new Date().toISOString().slice(0, 10))
  const target = parseISODate(date)
  const daysRemaining = Math.ceil((target.getTime() - today.getTime()) / 86400000)
  if (daysRemaining < 0) return { state: "expired", daysRemaining, date }
  if (daysRemaining === 0) return { state: "due_soon", daysRemaining, date }
  if (daysRemaining <= dueSoonDays) return { state: "due_soon", daysRemaining, date }
  return { state: "active", daysRemaining, date }
}

function countActiveDays(period: PayrollPeriod, hireDate: string | null, terminatedAt?: string | null): number {
  const periodStart = parseISODate(period.startDate)
  const periodEnd = parseISODate(period.endDate)
  const employmentStart = hireDate ? maxDate(periodStart, parseISODate(hireDate)) : periodStart
  const employmentEnd = terminatedAt ? minDate(periodEnd, parseISODate(terminatedAt)) : periodEnd

  if (employmentEnd.getTime() < employmentStart.getTime()) return 0
  return Math.floor((employmentEnd.getTime() - employmentStart.getTime()) / 86400000) + 1
}

function parseISODate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`)
}

function maxDate(a: Date, b: Date): Date {
  return a.getTime() > b.getTime() ? a : b
}

function minDate(a: Date, b: Date): Date {
  return a.getTime() < b.getTime() ? a : b
}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

function roundHours(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

function roundRatio(value: number): number {
  return Math.round((value + Number.EPSILON) * 10000) / 10000
}
