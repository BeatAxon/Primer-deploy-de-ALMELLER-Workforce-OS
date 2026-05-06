export type AttendanceExceptionRow = {
  profileId: string
  employeeName: string
  department: string | null
  hasClockIn: boolean
  hasClockOut: boolean
  lateMinutes: number
}

export type AttendanceSummaryRow = {
  date: string
  workedMinutes: number
  status: "present" | "late" | "absent" | "on_leave" | "remote"
}

export function calculateAttendanceMetrics({
  clockIn,
  clockOut,
  breakMinutes,
  scheduledStartAt,
}: {
  clockIn: string | null
  clockOut: string | null
  breakMinutes: number
  scheduledStartAt: string | null
}) {
  if (!clockIn || !clockOut) {
    return {
      workedMinutes: 0,
      activeMinutes: 0,
      inactiveMinutes: breakMinutes,
      lateMinutes: 0,
    }
  }

  const workedMinutes = Math.max(
    0,
    Math.floor((new Date(clockOut).getTime() - new Date(clockIn).getTime()) / 60_000) -
      breakMinutes
  )
  const inactiveMinutes = Math.max(0, breakMinutes)
  const activeMinutes = Math.max(0, workedMinutes - inactiveMinutes)
  const lateMinutes = scheduledStartAt
    ? Math.max(
        0,
        Math.floor((new Date(clockIn).getTime() - new Date(scheduledStartAt).getTime()) / 60_000)
      )
    : 0

  return {
    workedMinutes,
    activeMinutes,
    inactiveMinutes,
    lateMinutes,
  }
}

export function buildAttendanceAlerts(rows: AttendanceExceptionRow[]) {
  return {
    late: rows.filter((row) => row.lateMinutes > 0),
    missingClockIn: rows.filter((row) => !row.hasClockIn),
    missingClockOut: rows.filter((row) => row.hasClockIn && !row.hasClockOut),
  }
}

export function summarizeWeeklyAttendance(rows: AttendanceSummaryRow[]) {
  const totalWorkedHours =
    Math.round((rows.reduce((total, row) => total + row.workedMinutes, 0) / 60) * 10) / 10

  return {
    totalWorkedHours,
    presentDays: rows.filter((row) => row.status === "present" || row.status === "late").length,
    lateDays: rows.filter((row) => row.status === "late").length,
    absenceDays: rows.filter((row) => row.status === "absent").length,
    leaveDays: rows.filter((row) => row.status === "on_leave").length,
  }
}
