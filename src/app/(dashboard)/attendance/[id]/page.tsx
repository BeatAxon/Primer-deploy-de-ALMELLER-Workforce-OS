import Link from "next/link"
import { ArrowLeft } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { getEmployeeAttendanceDetail, computeAttendanceSnapshot } from "@/lib/attendance/queries"
import { formatDay, formatMinutes, formatTime, statusClass, statusLabel } from "../_components/shared"

type Params = Promise<{ id: string }>

export default async function AttendanceDetailPage({ params }: { params: Params }) {
  const { id } = await params
  const detail = await getEmployeeAttendanceDetail(id)

  if (!detail) {
    return (
      <div className="space-y-4">
        <Link href="/attendance" className={buttonVariants({ variant: "ghost", size: "sm" })}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Volver
        </Link>
        <Card className="border-slate-200 shadow-sm">
          <CardContent className="py-10 text-center text-sm text-slate-500">
            No se encontró el colaborador solicitado.
          </CardContent>
        </Card>
      </div>
    )
  }

  const employeeName =
    `${detail.employee.profile.first_name ?? ""} ${detail.employee.profile.last_name ?? ""}`.trim() ||
    detail.employee.profile.email

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <Link href="/attendance" className={buttonVariants({ variant: "ghost", size: "sm" })}>
        <ArrowLeft className="mr-2 h-4 w-4" />
        Volver a asistencia
      </Link>

      <Card className="border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="text-xl text-slate-900">{employeeName}</CardTitle>
          <CardDescription>
            {detail.employee.job_title ?? "Sin cargo"} · {detail.employee.department?.name ?? "Sin área"}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-4">
          <Metric label="Horas semana" value={`${detail.weeklySummary.totalWorkedHours} h`} />
          <Metric label="Días presentes" value={String(detail.weeklySummary.presentDays)} />
          <Metric label="Tardanzas" value={String(detail.weeklySummary.lateDays)} />
          <Metric label="Ausencias" value={String(detail.weeklySummary.absenceDays)} />
        </CardContent>
      </Card>

      <Card className="border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg text-slate-900">Historial detallado</CardTitle>
          <CardDescription>Últimos 21 días para revisión de RR.HH. y jefatura.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {detail.logs.map((log) => {
            const snapshot = computeAttendanceSnapshot(log)
            const cls = statusClass[log.status] ?? "bg-slate-100 text-slate-700"
            return (
              <div key={log.id} className="rounded-lg border border-slate-200 bg-white px-4 py-3">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <div className="text-sm font-medium text-slate-900">{formatDay(log.work_date)}</div>
                    <div className="text-xs text-slate-500">
                      Entrada {formatTime(log.clock_in)} · Salida {formatTime(log.clock_out)}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
                    <span>Activo {formatMinutes(snapshot.activeMinutes)}</span>
                    <span>Inactivo {formatMinutes(snapshot.inactiveMinutes)}</span>
                    <span>Retraso {snapshot.lateMinutes} min</span>
                    <Badge className={cls + " hover:" + cls}>{statusLabel[log.status] ?? log.status}</Badge>
                  </div>
                </div>
              </div>
            )
          })}
        </CardContent>
      </Card>
    </div>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
      <div className="text-[11px] uppercase tracking-wide text-slate-500">{label}</div>
      <div className="mt-0.5 text-base font-semibold text-slate-900">{value}</div>
    </div>
  )
}
