import Link from "next/link"
import {
  Users,
  CheckCircle2,
  AlertCircle,
  Activity,
  ClipboardList,
  CalendarDays,
  Brain,
  ArrowUpRight,
  ListChecks,
  ShieldAlert,
  UserPlus,
} from "lucide-react"
import type { ReactNode } from "react"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

import { requireMembership } from "@/lib/auth/session"
import {
  getOverviewData,
  type ActivityDistribution,
  type DepartmentSlice,
  type OverviewAlert,
  type RecentHirePreview,
  type TaskPreview,
} from "@/lib/overview/queries"
import {
  StatusBadge,
  TypeBadge,
  formatDateRange,
} from "../leave-requests/_components/shared"

export const dynamic = "force-dynamic"

export default async function OverviewPage() {
  const session = await requireMembership()
  const data = await getOverviewData()
  const {
    scope,
    kpis,
    byDepartment,
    activity,
    payroll,
    alerts,
    recentHires,
    upcomingTasks,
    pendingLeaves,
    recentAnnouncements,
    upcomingMeetings,
  } = data

  const firstName = session.firstName ?? session.email.split("@")[0]
  const attendanceCoverage = kpis.totalActive === 0 ? 0 : Math.round((kpis.presentToday / kpis.totalActive) * 100)
  const money = new Intl.NumberFormat("es-EC", { style: "currency", currency: "USD", maximumFractionDigits: 0 })
  const scopeCopy = scope.mode === "organization"
    ? "Organización completa"
    : scope.mode === "team"
      ? "Equipo directo"
      : "Mi operación"

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Command center</div>
              <Badge className="border border-[color:var(--brand-gold)]/30 bg-[color:var(--brand-gold-soft)] text-[color:var(--brand-navy)] hover:bg-[color:var(--brand-gold-soft)]">
                {scopeCopy}
              </Badge>
            </div>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
              Buenos días, {firstName}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {scope.label} · corte ejecutivo de RR.HH. y operaciones · {new Date().toLocaleDateString("es-EC", { dateStyle: "full" })}
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <HeaderMetric label="Cobertura" value={`${attendanceCoverage}%`} />
            <HeaderMetric label="Tareas abiertas" value={String(kpis.openTasks)} />
            <HeaderMetric label="Nómina base" value={money.format(kpis.payrollMonthlyBase)} />
          </div>
        </div>
      </div>

      <SectionTitle
        title="Resumen ejecutivo"
        description="Indicadores accionables del alcance visible por tu rol."
      />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
        <KPI
          title="Personal activo"
          value={kpis.totalActive}
          hint={kpis.onLeaveRoster > 0 ? `${kpis.onLeaveRoster} en permiso extendido` : "Roster sin bajas"}
          icon={<Users className="h-4 w-4" />}
          href="/employees"
        />
        <KPI
          title="Presentes hoy"
          value={kpis.presentToday}
          hint={`${kpis.lateToday} con atraso`}
          icon={<CheckCircle2 className="h-4 w-4" />}
          tone="emerald"
          href="/attendance"
        />
        <KPI
          title="Sin marcar"
          value={kpis.absentToday}
          hint={`${kpis.onLeaveToday} de permiso hoy`}
          icon={<AlertCircle className="h-4 w-4" />}
          tone={kpis.absentToday > 0 ? "amber" : "slate"}
          href="/attendance"
        />
        <KPI
          title="Solicitudes"
          value={kpis.pendingLeaves}
          hint="Requieren decisión"
          icon={<ClipboardList className="h-4 w-4" />}
          tone={kpis.pendingLeaves > 0 ? "violet" : "slate"}
          href="/leave-requests"
        />
        <KPI
          title="Tareas abiertas"
          value={kpis.openTasks}
          hint={kpis.overdueTasks > 0 ? `${kpis.overdueTasks} vencidas` : "Sin vencidas"}
          icon={<ListChecks className="h-4 w-4" />}
          tone={kpis.overdueTasks > 0 ? "red" : "blue"}
          href="/tasks"
        />
        <KPI
          title="Activos ahora"
          value={kpis.activeNow}
          hint={kpis.avgFocusToday != null ? `Focus promedio ${kpis.avgFocusToday}%` : "Sin datos de actividad"}
          icon={<Activity className="h-4 w-4" />}
          tone="blue"
        />
      </div>

      <SectionTitle
        title="Operación del día"
        description="Cobertura, marcaciones, tareas abiertas y salud básica de nómina."
      />
      <div className="grid gap-4 lg:grid-cols-3">
        <RiskCard
          title="Asistencia"
          value={`${attendanceCoverage}%`}
          detail={`${kpis.presentToday} presentes, ${kpis.absentToday} sin marcación`}
          status={kpis.absentToday > 0 ? "Revisar" : "Estable"}
          href="/attendance"
        />
        <RiskCard
          title="Nómina"
          value={money.format(payroll.monthlyBase)}
          detail={`${payroll.configuredEmployees} colaboradores con compensación configurada`}
          status={payroll.configuredEmployees < kpis.totalActive ? "Faltan fichas" : "Configurada"}
          href="/payroll"
        />
        <RiskCard
          title="Operación"
          value={`${kpis.openTasks}`}
          detail={`${kpis.overdueTasks} tareas vencidas · ${upcomingMeetings.length} reuniones próximas`}
          status={kpis.overdueTasks > 0 ? "Riesgo" : "En curso"}
          href="/tasks"
        />
      </div>

      <SectionTitle
        title="Alertas críticas"
        description="Lo que conviene resolver antes de que afecte la operación."
      />
      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <div className="flex items-center justify-between gap-4">
              <div>
                <CardTitle className="text-lg text-slate-900">Bandeja operativa</CardTitle>
                <CardDescription>Incidencias reales generadas desde attendance, tareas, permisos y payroll.</CardDescription>
              </div>
              <ShieldAlert className="h-5 w-5 text-amber-600" />
            </div>
          </CardHeader>
          <CardContent>
            {alerts.length === 0 ? (
              <EmptyInline text="No hay alertas operativas para este alcance." icon="check" />
            ) : (
              <AlertList alerts={alerts} />
            )}
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg text-slate-900">Acciones rápidas</CardTitle>
            <CardDescription>Entradas directas a los flujos que más destraban operación.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2">
            <QuickAction href="/attendance" label="Revisar asistencia" value={`${kpis.absentToday} sin marcación`} />
            <QuickAction href="/leave-requests" label="Resolver solicitudes" value={`${kpis.pendingLeaves} pendientes`} />
            <QuickAction href="/tasks" label="Priorizar tareas" value={`${kpis.overdueTasks} vencidas`} />
            <QuickAction href="/payroll" label="Validar nómina" value={`${payroll.configuredEmployees}/${kpis.totalActive} fichas`} />
          </CardContent>
        </Card>
      </div>

      <SectionTitle
        title="Nómina y attendance"
        description="Control diario de presencia combinado con preparación salarial."
      />
      <div className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg text-slate-900">Cobertura por área</CardTitle>
            <CardDescription>
              Presencia y atrasos de hoy distribuidos por departamento.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {byDepartment.length === 0 ? (
              <EmptyInline text="Aún no hay empleados activos en la organización." />
            ) : (
              <div className="space-y-4">
                {byDepartment.map((d) => (
                  <DepartmentBar key={d.id ?? "none"} slice={d} />
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg text-slate-900">Actividad de hoy</CardTitle>
            <CardDescription>
              Distribución agregada — sin capturar teclas, ventanas ni pantallas.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ActivityPanel activity={activity} avgFocus={kpis.avgFocusToday} />
          </CardContent>
        </Card>
      </div>

      <SectionTitle
        title="Tareas y deadlines"
        description="Trabajo abierto que requiere seguimiento táctico."
      />
      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <div className="flex items-center justify-between gap-4">
              <div>
                <CardTitle className="text-lg text-slate-900">Bandeja de decisión</CardTitle>
                <CardDescription>
                  Permisos y vacaciones que aún necesitan resolución.
                </CardDescription>
              </div>
              <ModuleLink href="/leave-requests" label="Abrir RR.HH." />
            </div>
          </CardHeader>
          <CardContent>
            {pendingLeaves.length === 0 ? (
              <EmptyInline text="La cola de aprobaciones está al día." icon="check" />
            ) : (
              <div className="space-y-3">
                {pendingLeaves.map((r) => {
                  const name =
                    `${r.profile?.first_name ?? ""} ${r.profile?.last_name ?? ""}`.trim() ||
                    r.profile?.email ||
                    "—"
                  return (
                    <div key={r.id} className="grid gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 md:grid-cols-[1fr_auto] md:items-center">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-semibold text-slate-900">{name}</p>
                          <StatusBadge status="pending" />
                          <TypeBadge type={r.type} />
                        </div>
                        <p className="mt-1 text-xs text-slate-500">{formatDateRange(r.start_date, r.end_date)} · {r.profile?.email}</p>
                        {r.reason && <p className="mt-2 line-clamp-1 text-sm text-slate-600">{r.reason}</p>}
                      </div>
                      <Link href="/leave-requests" className="text-sm font-medium text-blue-700 hover:text-blue-800">
                        Decidir
                      </Link>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <div className="flex items-center justify-between gap-4">
              <div>
                <CardTitle className="text-lg text-slate-900">Deadlines operativos</CardTitle>
                <CardDescription>Tareas abiertas ordenadas por vencimiento.</CardDescription>
              </div>
              <ModuleLink href="/tasks" label="Ver tareas" />
            </div>
          </CardHeader>
          <CardContent>
            {upcomingTasks.length === 0 ? (
              <EmptyInline text="No hay deadlines abiertos visibles." icon="check" />
            ) : (
              <TaskQueue tasks={upcomingTasks} />
            )}
          </CardContent>
        </Card>
      </div>

      <SectionTitle
        title="Anuncios, reuniones y altas"
        description="Comunicación interna, agenda próxima e ingresos recientes."
      />
      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <div className="flex items-center justify-between gap-4">
              <div>
                <CardTitle className="text-lg text-slate-900">Comunicaciones internas</CardTitle>
                <CardDescription>Comunicados recientes con prioridad editorial.</CardDescription>
              </div>
              <Link href="/announcements" className="text-sm text-blue-700 hover:text-blue-800 inline-flex items-center gap-1">
                Ver feed <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {recentAnnouncements.length === 0 ? (
              <EmptyInline text="No hay comunicados publicados para este tenant." />
            ) : (
              <div className="space-y-3">
                {recentAnnouncements.map((announcement) => (
                  <div key={announcement.id} className="rounded-lg border border-slate-200 bg-white px-4 py-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">{announcement.title}</p>
                        <p className="mt-1 text-xs text-slate-500">{formatWhen(announcement.published_at)}</p>
                      </div>
                      <Badge className={announcement.priority === "urgent" ? "bg-red-100 text-red-800 hover:bg-red-100" : announcement.priority === "high" ? "bg-amber-100 text-amber-800 hover:bg-amber-100" : "bg-slate-100 text-slate-700 hover:bg-slate-100"}>
                        {announcement.priority}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <div className="flex items-center justify-between gap-4">
              <div>
                <CardTitle className="text-lg text-slate-900">Agenda inmediata</CardTitle>
                <CardDescription>Reuniones próximas desde el calendario interno.</CardDescription>
              </div>
              <Link href="/meetings" className="text-sm text-blue-700 hover:text-blue-800 inline-flex items-center gap-1">
                Ver agenda <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {upcomingMeetings.length === 0 ? (
              <EmptyInline text="Agenda despejada para los próximos bloques." icon="check" />
            ) : (
              <div className="space-y-3">
                {upcomingMeetings.map((meeting) => (
                  <div key={meeting.id} className="rounded-lg border border-slate-200 bg-white px-4 py-3">
                    <p className="text-sm font-medium text-slate-900">{meeting.title}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {formatWhen(meeting.starts_at)} · {meeting.location ?? (meeting.external_event_url ? "Online" : "Sin ubicación")}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <div className="flex items-center justify-between gap-4">
              <div>
                <CardTitle className="text-lg text-slate-900">Altas recientes</CardTitle>
                <CardDescription>Nuevas personas activas en el alcance visible.</CardDescription>
              </div>
              <Link href="/employees/new" className="text-sm text-blue-700 hover:text-blue-800 inline-flex items-center gap-1">
                Alta <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {recentHires.length === 0 ? (
              <EmptyInline text="Aún no hay fechas de ingreso registradas." />
            ) : (
              <RecentHiresList hires={recentHires} />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

// -----------------------------------------------------------------------------
// Widgets
// -----------------------------------------------------------------------------

const toneBg: Record<string, string> = {
  slate: "bg-slate-100 text-slate-700",
  emerald: "bg-emerald-100 text-emerald-700",
  amber: "bg-amber-100 text-amber-700",
  red: "bg-red-100 text-red-700",
  violet: "bg-violet-100 text-violet-700",
  blue: "bg-blue-100 text-blue-700",
}

function SectionTitle({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex flex-col gap-1 pt-2 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h3 className="text-sm font-semibold uppercase tracking-[0.16em] text-[color:var(--brand-navy)]">
          {title}
        </h3>
        <p className="mt-1 text-sm text-slate-500">{description}</p>
      </div>
    </div>
  )
}

function KPI({
  title,
  value,
  hint,
  icon,
  tone = "slate",
  href,
}: {
  title: string
  value: number
  hint: string
  icon: ReactNode
  tone?: string
  href?: string
}) {
  const body = (
    <Card className="border-slate-200 shadow-sm hover:shadow transition-shadow">
      <CardContent className="py-4">
        <div className="flex items-center justify-between">
          <span className="text-xs uppercase tracking-wide text-slate-500">{title}</span>
          <span className={`inline-flex h-7 w-7 items-center justify-center rounded-full ${toneBg[tone]}`}>
            {icon}
          </span>
        </div>
        <div className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">{value}</div>
        <div className="text-xs text-slate-500 mt-0.5">{hint}</div>
      </CardContent>
    </Card>
  )
  return href ? <Link href={href}>{body}</Link> : body
}

function AlertList({ alerts }: { alerts: OverviewAlert[] }) {
  const severityClasses: Record<OverviewAlert["severity"], string> = {
    critical: "border border-red-200 bg-red-50 text-red-800 hover:bg-red-50",
    warning: "border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-50",
    info: "border border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-50",
  }
  const severityLabel: Record<OverviewAlert["severity"], string> = {
    critical: "Crítico",
    warning: "Atención",
    info: "Seguimiento",
  }

  return (
    <div className="space-y-3">
      {alerts.map((alert) => (
        <Link
          key={alert.id}
          href={alert.href}
          className="grid gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 transition-colors hover:border-[color:var(--brand-gold)]/50 md:grid-cols-[1fr_auto] md:items-center"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className={severityClasses[alert.severity]}>
                {severityLabel[alert.severity]}
              </Badge>
              <p className="truncate text-sm font-semibold text-slate-900">{alert.title}</p>
            </div>
            <p className="mt-1 text-sm text-slate-500">{alert.detail}</p>
          </div>
          <span className="inline-flex items-center gap-1 text-sm font-medium text-blue-700">
            Abrir <ArrowUpRight className="h-4 w-4" />
          </span>
        </Link>
      ))}
    </div>
  )
}

function QuickAction({ href, label, value }: { href: string; label: string; value: string }) {
  return (
    <Link
      href={href}
      className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2.5 transition-colors hover:border-[color:var(--brand-gold)]/50 hover:bg-slate-50"
    >
      <span className="text-sm font-medium text-slate-800">{label}</span>
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
        {value}
        <ArrowUpRight className="h-3.5 w-3.5" />
      </span>
    </Link>
  )
}

function HeaderMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-28 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
      <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-500">{label}</div>
      <div className="mt-0.5 text-sm font-semibold text-slate-950 tabular-nums">{value}</div>
    </div>
  )
}

function RecentHiresList({ hires }: { hires: RecentHirePreview[] }) {
  return (
    <div className="space-y-3">
      {hires.map((hire) => {
        const name =
          `${hire.profile?.first_name ?? ""} ${hire.profile?.last_name ?? ""}`.trim() ||
          hire.profile?.email ||
          "Sin nombre"
        return (
          <Link
            href={`/employees/${hire.profile_id}`}
            key={hire.profile_id}
            className="flex items-start gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 transition-colors hover:border-[color:var(--brand-gold)]/50"
          >
            <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[color:var(--brand-gold-soft)] text-[color:var(--brand-navy)]">
              <UserPlus className="h-4 w-4" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-slate-900">{name}</span>
              <span className="mt-1 block text-xs text-slate-500">
                {hire.job_title ?? "Sin cargo"} · {hire.department}
              </span>
              <span className="mt-1 block text-[11px] text-slate-400">
                Ingreso {hire.hire_date ? formatDateOnly(hire.hire_date) : "sin fecha"}
              </span>
            </span>
          </Link>
        )
      })}
    </div>
  )
}

function RiskCard({
  title,
  value,
  detail,
  status,
  href,
}: {
  title: string
  value: string
  detail: string
  status: string
  href: string
}) {
  const needsAttention = status === "Riesgo" || status === "Faltan fichas" || status === "Revisar"
  return (
    <Link href={href}>
      <Card className="border-slate-200 bg-white shadow-sm transition-shadow hover:shadow">
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">{title}</div>
              <div className="mt-1 text-2xl font-bold tracking-tight text-slate-950">{value}</div>
              <div className="mt-1 text-sm text-slate-500">{detail}</div>
            </div>
            <Badge className={needsAttention ? "bg-amber-100 text-amber-800 hover:bg-amber-100" : "bg-emerald-100 text-emerald-800 hover:bg-emerald-100"}>
              {status}
            </Badge>
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}

function ModuleLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1 text-sm font-medium text-blue-700 hover:text-blue-800">
      {label}
      <ArrowUpRight className="h-4 w-4" />
    </Link>
  )
}

function TaskQueue({ tasks }: { tasks: TaskPreview[] }) {
  return (
    <div className="space-y-3">
      {tasks.map((task) => {
        const assignee =
          `${task.assignee?.first_name ?? ""} ${task.assignee?.last_name ?? ""}`.trim() ||
          task.assignee?.email ||
          "Sin asignado"
        return (
          <div key={task.id} className="rounded-lg border border-slate-200 bg-white px-4 py-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">{task.title}</p>
                <p className="mt-1 text-xs text-slate-500">
                  {assignee} · vence {task.due_date ? formatDateOnly(task.due_date) : "sin fecha"}
                </p>
              </div>
              <Badge className={task.priority === "urgent" ? "bg-red-100 text-red-800 hover:bg-red-100" : task.priority === "high" ? "bg-amber-100 text-amber-800 hover:bg-amber-100" : "bg-blue-100 text-blue-800 hover:bg-blue-100"}>
                {task.priority}
              </Badge>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function DepartmentBar({ slice }: { slice: DepartmentSlice }) {
  const pct = slice.total === 0 ? 0 : Math.round((slice.present / slice.total) * 100)
  return (
    <div>
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium text-slate-800">{slice.name}</span>
        <span className="text-slate-500 text-xs">
          {slice.present}/{slice.total} presentes · {slice.late} tarde · {slice.absent} sin marcar
        </span>
      </div>
      <div className="mt-1.5 h-2 rounded-full bg-slate-100 overflow-hidden flex">
        <div
          className="h-full bg-emerald-500"
          style={{ width: `${((slice.present - slice.late) / Math.max(1, slice.total)) * 100}%` }}
        />
        <div
          className="h-full bg-amber-500"
          style={{ width: `${(slice.late / Math.max(1, slice.total)) * 100}%` }}
        />
        <div
          className="h-full bg-slate-300"
          style={{ width: `${(slice.absent / Math.max(1, slice.total)) * 100}%` }}
        />
      </div>
      <div className="mt-1 text-[11px] text-slate-400">{pct}% de cobertura</div>
    </div>
  )
}

const stateColor: Record<string, string> = {
  active: "bg-emerald-500",
  idle: "bg-amber-400",
  on_break: "bg-blue-500",
  offline: "bg-slate-300",
}

const stateLabel: Record<string, string> = {
  active: "Activo",
  idle: "Idle",
  on_break: "Pausa",
  offline: "Offline",
}

function ActivityPanel({
  activity,
  avgFocus,
}: {
  activity: ActivityDistribution
  avgFocus: number | null
}) {
  if (activity.totalSnapshots === 0) {
    return (
      <EmptyInline
        text="Aún no hay snapshots de actividad para hoy. Conecta tu cliente de escritorio o integra capturas vía API."
      />
    )
  }

  const total = activity.totalSnapshots
  const focusMin = activity.focusMinutes
  const collabMin = activity.collaborationMinutes

  const fmtH = (min: number) => {
    const h = Math.floor(min / 60)
    const m = min % 60
    return h > 0 ? `${h}h ${m}m` : `${m}m`
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3">
        <MiniStat
          icon={<Brain className="h-3.5 w-3.5" />}
          label="Focus time"
          value={fmtH(focusMin)}
          hint={avgFocus != null ? `Score ${avgFocus}%` : "—"}
          tone="emerald"
        />
        <MiniStat
          icon={<CalendarDays className="h-3.5 w-3.5" />}
          label="Colaboración"
          value={fmtH(collabMin)}
          hint="Reuniones + comunicación"
          tone="blue"
        />
      </div>

      <div>
        <div className="text-xs uppercase tracking-wide text-slate-500 mb-2">
          Estado agregado
        </div>
        <div className="h-3 rounded-full bg-slate-100 overflow-hidden flex">
          {(["active", "idle", "on_break", "offline"] as const).map((k) => (
            <div
              key={k}
              className={`h-full ${stateColor[k]}`}
              style={{ width: `${(activity.byState[k] / total) * 100}%` }}
              title={`${stateLabel[k]}: ${activity.byState[k]}`}
            />
          ))}
        </div>
        <div className="mt-2 flex flex-wrap gap-3 text-xs">
          {(["active", "idle", "on_break", "offline"] as const).map((k) => (
            <span key={k} className="inline-flex items-center gap-1.5 text-slate-600">
              <span className={`h-2 w-2 rounded-full ${stateColor[k]}`} />
              {stateLabel[k]} · {activity.byState[k]}
            </span>
          ))}
        </div>
      </div>

      <p className="text-[11px] text-slate-400">
        Privacidad: solo se agregan estado, foco y categoría de herramienta — nunca teclas, URLs o pantallas.
      </p>
    </div>
  )
}

function MiniStat({
  icon,
  label,
  value,
  hint,
  tone,
}: {
  icon: ReactNode
  label: string
  value: string
  hint: string
  tone: string
}) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2.5">
      <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wide text-slate-500">
        <span className={`inline-flex h-5 w-5 items-center justify-center rounded-full ${toneBg[tone]}`}>
          {icon}
        </span>
        {label}
      </div>
      <div className="mt-1 text-xl font-semibold text-slate-900">{value}</div>
      <div className="text-[11px] text-slate-500">{hint}</div>
    </div>
  )
}

function EmptyInline({ text, icon }: { text: string; icon?: "check" }) {
  return (
    <div className="flex items-center gap-3 py-6 text-sm text-slate-500">
      {icon === "check" ? (
        <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100">Al día</Badge>
      ) : (
        <Badge className="bg-slate-100 text-slate-600 hover:bg-slate-100">Sin datos</Badge>
      )}
      <span>{text}</span>
    </div>
  )
}

function formatWhen(iso: string) {
  return new Date(iso).toLocaleString("es-CL", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  })
}

function formatDateOnly(date: string) {
  return new Date(`${date}T00:00:00`).toLocaleDateString("es-EC", {
    day: "2-digit",
    month: "short",
  })
}
