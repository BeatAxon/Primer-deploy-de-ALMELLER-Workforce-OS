import Link from "next/link"
import { AlertTriangle, Clock, Clock3, Download, FileText } from "lucide-react"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

import { requireMembership } from "@/lib/auth/session"
import {
  canViewTeam,
  buildTeamAlerts,
  computeAttendanceSnapshot,
  computeWorkedMinutes,
  deriveState,
  listAttendanceDepartments,
  getTodayLog,
  listMyHistory,
  listTeamAttendance,
  summarizeTeam,
  todayISODate,
  type AttendanceStatus,
  type TodayState,
} from "@/lib/attendance/queries"
import { ActionPanel } from "./_components/ActionPanel"
import { TeamFilters } from "./_components/TeamFilters"
import {
  formatDay,
  formatMinutes,
  formatTime,
  statusClass,
  statusLabel,
} from "./_components/shared"

export const dynamic = "force-dynamic"

type SP = Promise<{ date?: string; q?: string; status?: string; department?: string }>

const stateLabel: Record<TodayState, string> = {
  none: "Sin iniciar",
  clocked_in: "Trabajando",
  on_break: "En pausa",
  clocked_out: "Jornada cerrada",
}

const stateClass: Record<TodayState, string> = {
  none: "bg-slate-100 text-slate-700",
  clocked_in: "bg-emerald-100 text-emerald-800",
  on_break: "bg-amber-100 text-amber-800",
  clocked_out: "bg-blue-100 text-blue-800",
}

function initials(first: string | null, last: string | null, email: string) {
  const a = (first ?? "").trim()
  const b = (last ?? "").trim()
  if (a || b) return `${a.charAt(0)}${b.charAt(0)}`.toUpperCase() || "?"
  return (email.charAt(0) || "?").toUpperCase()
}

export default async function AttendancePage({ searchParams }: { searchParams: SP }) {
  const session = await requireMembership()
  const sp = await searchParams

  const [todayLog, history, departments] = await Promise.all([
    getTodayLog(),
    listMyHistory(14),
    listAttendanceDepartments(),
  ])
  const state = deriveState(todayLog)
  const workedNow = todayLog ? computeWorkedMinutes(todayLog) : 0
  const todaySnapshot = computeAttendanceSnapshot(todayLog)

  const showTeam = canViewTeam(session.role)
  const team = showTeam
    ? await listTeamAttendance({
        date: sp.date,
        q: sp.q,
        department: sp.department,
        status: (sp.status as AttendanceStatus | "absent_today" | "all" | undefined) ?? "all",
      })
    : null
  const summary = team ? summarizeTeam(team.rows) : null
  const alerts = team ? buildTeamAlerts(team.rows) : null

  const myName =
    `${session.firstName ?? ""} ${session.lastName ?? ""}`.trim() || session.email
  const teamExportParams = new URLSearchParams()
  teamExportParams.set("scope", "team")
  teamExportParams.set("date", team?.date ?? sp.date ?? todayISODate())
  if (sp.q) teamExportParams.set("q", sp.q)
  if (sp.department) teamExportParams.set("department", sp.department)
  if (sp.status) teamExportParams.set("status", sp.status)

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Asistencia</h2>
          <p className="text-slate-500">
            Marca tu jornada, revisa tu historial y —si aplica— supervisa al equipo.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/attendance/export?scope=mine&format=xlsx" className={buttonVariants({ variant: "outline" })}>
            <Download className="h-4 w-4" />
            Mi Excel
          </Link>
          <Link href="/attendance/export?scope=mine&format=pdf" className={buttonVariants({ variant: "outline" })}>
            <FileText className="h-4 w-4" />
            Mi PDF
          </Link>
        </div>
      </div>

      {/* -------- Mi jornada -------- */}
      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <div className="flex items-start justify-between gap-4">
              <div>
                <CardTitle className="text-lg text-slate-900">Mi jornada hoy</CardTitle>
                <CardDescription>{myName} · {todayISODate()}</CardDescription>
              </div>
              <Badge className={stateClass[state] + " hover:" + stateClass[state]}>
                {stateLabel[state]}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <Stat label="Entrada" value={formatTime(todayLog?.clock_in ?? null)} />
              <Stat label="Salida" value={formatTime(todayLog?.clock_out ?? null)} />
              <Stat label="Pausas" value={`${todayLog?.break_minutes ?? 0} min`} />
              <Stat label="Trabajado" value={formatMinutes(workedNow)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Stat label="Tiempo activo" value={formatMinutes(todaySnapshot.activeMinutes)} />
              <Stat label="Tiempo inactivo" value={formatMinutes(todaySnapshot.inactiveMinutes)} />
            </div>
            <ActionPanel state={state} />
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg text-slate-900">Historial reciente</CardTitle>
            <CardDescription>Últimos 14 días marcados.</CardDescription>
          </CardHeader>
          <CardContent>
            {history.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
                <Clock className="h-8 w-8 text-slate-300" />
                <p className="text-sm text-slate-500">
                  Aún no tienes marcaciones. Usa <b>Marcar entrada</b> para comenzar.
                </p>
              </div>
            ) : (
              <div className="rounded-lg border border-slate-200 overflow-hidden">
                <Table>
                  <TableHeader className="bg-slate-50">
                    <TableRow>
                      <TableHead>Día</TableHead>
                      <TableHead>Entrada</TableHead>
                      <TableHead>Salida</TableHead>
                      <TableHead>Total</TableHead>
                      <TableHead className="text-right">Estado</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {history.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell className="text-sm text-slate-900">
                          {formatDay(r.work_date)}
                        </TableCell>
                        <TableCell className="text-sm text-slate-700">
                          {formatTime(r.clock_in)}
                        </TableCell>
                        <TableCell className="text-sm text-slate-700">
                          {formatTime(r.clock_out)}
                        </TableCell>
                        <TableCell className="text-sm text-slate-700">
                          {r.total_hours != null ? `${r.total_hours.toFixed(2)} h` : "—"}
                        </TableCell>
                        <TableCell className="text-right">
                          <Badge
                            className={
                              (statusClass[r.status] ?? "bg-slate-100 text-slate-700") +
                              " hover:" +
                              (statusClass[r.status] ?? "bg-slate-100 text-slate-700")
                            }
                          >
                            {statusLabel[r.status] ?? r.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg text-slate-900">Resumen semanal</CardTitle>
          <CardDescription>Acumulado operativo de los últimos 5 días hábiles.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-5">
          {history.slice(0, 5).reverse().map((r) => {
            const snapshot = computeAttendanceSnapshot(r)
            return (
              <div key={r.id} className="rounded-lg border border-slate-200 bg-white px-3 py-3">
                <div className="text-[11px] uppercase tracking-wide text-slate-500">
                  {formatDay(r.work_date)}
                </div>
                <div className="mt-1 text-base font-semibold text-slate-900">
                  {formatMinutes(snapshot.workedMinutes)}
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  Activo {formatMinutes(snapshot.activeMinutes)}
                </div>
              </div>
            )
          })}
        </CardContent>
      </Card>

      {/* -------- Vista de equipo -------- */}
      {showTeam && team && summary && alerts && (
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg text-slate-900">Vista de equipo</CardTitle>
            <CardDescription>
              Asistencia de la organización para la fecha seleccionada.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              <KPI label="Roster" value={summary.total} />
              <KPI label="Presentes" value={summary.present} tone="emerald" />
              <KPI label="Atrasos" value={summary.late} tone="amber" />
              <KPI label="Ausentes" value={summary.absent} tone="red" />
              <KPI label="De permiso" value={summary.onLeave} tone="violet" />
            </div>

            <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
              <TeamFilters defaultDate={todayISODate()} departments={departments} />
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                <div className="flex items-center gap-2 font-medium">
                  <AlertTriangle className="h-4 w-4" />
                  Alertas del día filtrado
                </div>
                <div className="mt-2 text-xs">
                  {alerts.late.length} tardanzas · {alerts.missingClockIn.length} sin entrada · {alerts.missingClockOut.length} sin salida
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link href={`/attendance/export?${new URLSearchParams([...teamExportParams, ["format", "xlsx"]]).toString()}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                    <Download className="h-4 w-4" />
                    Exportar Excel
                  </Link>
                  <Link href={`/attendance/export?${new URLSearchParams([...teamExportParams, ["format", "pdf"]]).toString()}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                    <FileText className="h-4 w-4" />
                    Exportar PDF
                  </Link>
                </div>
              </div>
            </div>

            {team.rows.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                <Clock3 className="h-8 w-8 text-slate-300" />
                <p className="text-sm text-slate-500">
                  No hay registros que coincidan con los filtros actuales.
                </p>
              </div>
            ) : (
              <div className="rounded-lg border border-slate-200 overflow-hidden">
                <Table>
                  <TableHeader className="bg-slate-50">
                    <TableRow>
                      <TableHead>Empleado</TableHead>
                      <TableHead>Cargo / Área</TableHead>
                      <TableHead>Entrada</TableHead>
                      <TableHead>Salida</TableHead>
                      <TableHead>Pausas</TableHead>
                      <TableHead className="text-right">Estado</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {team.rows.map((r) => {
                      const name =
                        `${r.first_name ?? ""} ${r.last_name ?? ""}`.trim() || r.email
                      const status: AttendanceStatus | "absent" =
                        !r.log || !r.log.clock_in ? "absent" : r.log.status
                      const label =
                        status === "absent" ? "Sin marcar" : statusLabel[status] ?? status
                      const cls =
                        status === "absent"
                          ? "bg-slate-100 text-slate-700"
                          : statusClass[status] ?? "bg-slate-100 text-slate-700"
                      return (
                        <TableRow key={r.profile_id}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <Avatar className="h-8 w-8 border border-slate-200">
                                <AvatarFallback className="bg-blue-50 text-blue-700 text-[11px] font-medium">
                                  {initials(r.first_name, r.last_name, r.email)}
                                </AvatarFallback>
                              </Avatar>
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-slate-900 truncate">
                                  {name}
                                </p>
                                <p className="text-xs text-slate-500 truncate">{r.email}</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm text-slate-900">{r.job_title ?? "—"}</div>
                            <div className="text-xs text-slate-500">
                              {r.department ?? "Sin departamento"}
                            </div>
                          </TableCell>
                          <TableCell className="text-sm text-slate-700">
                            {formatTime(r.log?.clock_in ?? null)}
                          </TableCell>
                          <TableCell className="text-sm text-slate-700">
                            {formatTime(r.log?.clock_out ?? null)}
                          </TableCell>
                          <TableCell className="text-sm text-slate-700">
                            {r.log?.break_minutes ?? 0} min
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="inline-flex items-center gap-2">
                              <Link
                                href={`/attendance/${r.profile_id}`}
                                className={buttonVariants({ variant: "ghost", size: "sm" })}
                              >
                                Detalle
                              </Link>
                              <Badge className={cls + " hover:" + cls}>{label}</Badge>
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
      <div className="text-[11px] uppercase tracking-wide text-slate-500">{label}</div>
      <div className="mt-0.5 text-base font-semibold text-slate-900">{value}</div>
    </div>
  )
}

const toneMap: Record<string, string> = {
  emerald: "text-emerald-700",
  amber: "text-amber-700",
  red: "text-red-700",
  violet: "text-violet-700",
}

function KPI({ label, value, tone }: { label: string; value: number; tone?: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2.5">
      <div className="text-[11px] uppercase tracking-wide text-slate-500">{label}</div>
      <div className={"mt-0.5 text-2xl font-semibold " + (tone ? toneMap[tone] : "text-slate-900")}>
        {value}
      </div>
    </div>
  )
}
