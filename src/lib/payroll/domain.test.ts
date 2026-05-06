import assert from "node:assert/strict"

import {
  calculatePayrollEntry,
  getMonthPeriod,
  sumWorkedHours,
  type PayrollAttendanceLog,
} from "./domain.ts"

const period = getMonthPeriod("2026-04")

assert.equal(period.startDate, "2026-04-01")
assert.equal(period.endDate, "2026-04-30")
assert.equal(period.daysInMonth, 30)

const logs: PayrollAttendanceLog[] = [
  { clock_in: "2026-04-01T13:00:00.000Z", clock_out: "2026-04-01T21:30:00.000Z", break_minutes: 30, total_hours: null },
  { clock_in: null, clock_out: null, break_minutes: 0, total_hours: 4 },
]

assert.equal(sumWorkedHours(logs), 12)

const entry = calculatePayrollEntry({
  period,
  compensation: {
    baseSalaryMonthly: 3000,
    weeklyHours: 40,
    fixedBonus: 100,
    fixedDiscount: 50,
    hireDate: "2026-04-16",
    payrollRegime: "employee",
    iessApplicable: true,
    incomeTaxWithholding: 25,
    contractorTaxWithholding: 0,
    accruesThirteenth: true,
    accruesFourteenth: true,
    reserveFundMonthly: true,
    contractStartsOn: "2026-04-16",
    contractEndsOn: "2026-12-31",
    probationEnabled: true,
    probationEndsOn: "2026-07-14",
  },
  workedHours: 100,
  overtimeRule: {
    standardWeeklyHours: 40,
    supplementaryMultiplier: 1.5,
    extraordinaryMultiplier: 2,
    supplementaryMonthlyCapHours: 8,
    iessEmployeeRate: 0.0945,
    iessEmployerRate: 0.1115,
    unifiedBasicSalary: 482,
  },
})

assert.equal(entry.activeDays, 15)
assert.equal(entry.prorationFactor, 0.5)
assert.equal(entry.expectedHours, 86.67)
assert.equal(entry.overtimeHours, 13.33)
assert.equal(entry.supplementaryOvertimeHours, 8)
assert.equal(entry.extraordinaryOvertimeHours, 5.33)
assert.equal(entry.baseSalaryProportional, 1500)
assert.equal(entry.employeeIessContribution, 188.26)
assert.equal(entry.employerIessContribution, 222.13)
assert.equal(entry.thirteenthAccrual, 157.68)
assert.equal(entry.fourteenthAccrual, 20.08)
assert.equal(entry.reserveFundAmount, 125)
assert.equal(entry.incomeTaxWithholding, 25)
assert.equal(entry.netTotal, 1853.93)
assert.equal(entry.contractExpiryStatus.date, "2026-12-31")
assert.equal(entry.probationStatus.date, "2026-07-14")

console.log("payroll domain tests passed")
