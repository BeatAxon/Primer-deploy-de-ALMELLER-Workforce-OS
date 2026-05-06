import { NextRequest } from "next/server"

import { requireMembership } from "@/lib/auth/session"
import {
  canViewTeam,
  computeAttendanceSnapshot,
  listMyHistory,
  listTeamAttendance,
  todayISODate,
  type AttendanceStatus,
} from "@/lib/attendance/queries"
import { exportResponse, type ExportReport } from "@/lib/export/reports"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  const session = await requireMembership()
  const params = request.nextUrl.searchParams
  const format = params.get("format") === "pdf" ? "pdf" : "xlsx"
  const scope = params.get("scope") === "team" ? "team" : "mine"
  const date = params.get("date") || todayISODate()

  if (scope === "team" && canViewTeam(session.role)) {
    const team = await listTeamAttendance({
      date,
      q: params.get("q") ?? undefined,
      department: params.get("department") ?? undefined,
      status: (params.get("status") as AttendanceStatus | "absent_today" | "all" | null) ?? "all",
    })
    const report: ExportReport = {
      title: `Asistencia de equipo ${team.date}`,
      sheetName: "Attendance Team",
      organization: session.organizationId,
      filename: `almeller-attendance-team-${team.date}`,
      subtitle: "Roster visible con marcación del día seleccionado.",
      summary: [
        { label: "Registros", value: String(team.rows.length) },
        { label: "Generado por", value: session.email },
      ],
      columns: ["Empleado", "Email", "Cargo", "Departamento", "Entrada", "Salida", "Pausas", "Estado"],
      rows: team.rows.map((row) => [
        `${row.first_name ?? ""} ${row.last_name ?? ""}`.trim() || row.email,
        row.email,
        row.job_title ?? "",
        row.department ?? "Sin departamento",
        row.log?.clock_in ? new Date(row.log.clock_in).toLocaleTimeString("es-EC") : "",
        row.log?.clock_out ? new Date(row.log.clock_out).toLocaleTimeString("es-EC") : "",
        row.log?.break_minutes ?? 0,
        row.log?.status ?? "absent",
      ]),
    }
    return exportResponse(report, format)
  }

  const history = await listMyHistory(30)
  const report: ExportReport = {
    title: "Mi historial de asistencia",
    sheetName: "My Attendance",
    organization: session.organizationId,
    filename: `almeller-attendance-my-${new Date().toISOString().slice(0, 10)}`,
    subtitle: "Últimos 30 días visibles para el usuario autenticado.",
    summary: [
      { label: "Registros", value: String(history.length) },
      { label: "Usuario", value: session.email },
    ],
    columns: ["Fecha", "Entrada", "Salida", "Pausas", "Horas total", "Activo min", "Inactivo min", "Estado"],
    rows: history.map((log) => {
      const snapshot = computeAttendanceSnapshot(log)
      return [
        log.work_date,
        log.clock_in ? new Date(log.clock_in).toLocaleTimeString("es-EC") : "",
        log.clock_out ? new Date(log.clock_out).toLocaleTimeString("es-EC") : "",
        log.break_minutes,
        log.total_hours ?? "",
        snapshot.activeMinutes,
        snapshot.inactiveMinutes,
        log.status,
      ]
    }),
  }

  return exportResponse(report, format)
}
