import test from "node:test"
import assert from "node:assert/strict"

import {
  buildAttendanceAlerts,
  calculateAttendanceMetrics,
  summarizeWeeklyAttendance,
} from "./domain.ts"

test("calculateAttendanceMetrics derives worked, active, inactive and late minutes", () => {
  const metrics = calculateAttendanceMetrics({
    clockIn: "2026-04-24T09:21:00.000Z",
    clockOut: "2026-04-24T18:03:00.000Z",
    breakMinutes: 42,
    scheduledStartAt: "2026-04-24T09:00:00.000Z",
  })

  assert.equal(metrics.workedMinutes, 480)
  assert.equal(metrics.activeMinutes, 438)
  assert.equal(metrics.inactiveMinutes, 42)
  assert.equal(metrics.lateMinutes, 21)
})

test("buildAttendanceAlerts flags tardiness and missing marks", () => {
  const alerts = buildAttendanceAlerts([
    {
      profileId: "1",
      employeeName: "Camila Fuentes",
      department: "Administrativo",
      hasClockIn: true,
      hasClockOut: false,
      lateMinutes: 18,
    },
    {
      profileId: "2",
      employeeName: "Diego Morales",
      department: "Operaciones",
      hasClockIn: false,
      hasClockOut: false,
      lateMinutes: 0,
    },
  ])

  assert.equal(alerts.late.length, 1)
  assert.equal(alerts.missingClockIn.length, 1)
  assert.equal(alerts.missingClockOut.length, 1)
})

test("summarizeWeeklyAttendance aggregates hours and exceptions", () => {
  const summary = summarizeWeeklyAttendance([
    { date: "2026-04-20", workedMinutes: 450, status: "present" },
    { date: "2026-04-21", workedMinutes: 465, status: "late" },
    { date: "2026-04-22", workedMinutes: 0, status: "absent" },
    { date: "2026-04-23", workedMinutes: 480, status: "present" },
    { date: "2026-04-24", workedMinutes: 0, status: "on_leave" },
  ])

  assert.equal(summary.totalWorkedHours, 23.3)
  assert.equal(summary.presentDays, 3)
  assert.equal(summary.lateDays, 1)
  assert.equal(summary.absenceDays, 1)
  assert.equal(summary.leaveDays, 1)
})
