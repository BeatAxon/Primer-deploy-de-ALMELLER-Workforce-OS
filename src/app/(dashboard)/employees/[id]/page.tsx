import Link from "next/link"
import { ArrowLeft, CalendarDays, ClipboardList, CreditCard, FileText, Phone, UserRound } from "lucide-react"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { requireMembership } from "@/lib/auth/session"
import { createClient } from "@/lib/supabase/server"
import {
  getEmployee,
  listEmployeeContractTypes,
  listDepartments,
  type EmployeeWithManager,
} from "@/lib/employees/queries"
import type { AttendanceLog } from "@/lib/attendance/queries"
import { canManageEmployeeDocuments, listEmployeeDocuments } from "@/lib/employee-documents/queries"
import type { LeaveWithProfile } from "@/lib/leave-requests/queries"
import { EmployeeDocuments } from "../_components/EmployeeDocuments"
import { EmployeeEditForm } from "../_components/EmployeeEditForm"
import { RoleBadge, StatusDot, formatDate, initials } from "../_components/shared"
import { formatTime, statusLabel } from "../../attendance/_components/shared"
import { StatusBadge, TypeBadge, formatDateRange } from "../../leave-requests/_components/shared"

export const dynamic = "force-dynamic"

type Params = Promise<{ id: string }>

function canEdit(role: string) {
  return role === "owner" || role === "admin" || role === "hr_manager"
}

export default async function EmployeeDetailPage({ params }: { params: Params }) {
  const session = await requireMembership()
  const { id } = await params
  const supabase = await createClient()

  const [employee, departments, contractTypes, documents, attendanceRes, requestsRes] = await Promise.all([
    getEmployee(id),
    listDepartments(),
    listEmployeeContractTypes(),
    listEmployeeDocuments(id),
    supabase
      .from("attendance_logs")
      .select("*")
      .eq("profile_id", id)
      .order("work_date", { ascending: false })
      .limit(8)
      .returns<AttendanceLog[]>(),
    supabase
      .from("leave_requests")
      .select(
        `
        id, organization_id, profile_id, type, start_date, end_date, status,
        approver_id, reason, decision_note, decided_at, created_at,
        profile:profiles!leave_requests_profile_id_fkey ( first_name, last_name, email ),
        approver:profiles!leave_requests_approver_id_fkey ( first_name, last_name )
      `
      )
      .eq("profile_id", id)
      .order("created_at", { ascending: false })
      .limit(6)
      .returns<LeaveWithProfile[]>(),
  ])

  if (attendanceRes.error) throw new Error(attendanceRes.error.message)
  if (requestsRes.error) throw new Error(requestsRes.error.message)

  if (!employee) {
    return (
      <div className="rounded-lg border border-dashed border-slate-200 bg-white px-8 py-16 text-center">
        <h2 className="text-lg font-semibold text-slate-900">Colaborador no disponible</h2>
        <p className="mt-2 text-sm text-slate-500">
          El registro no existe o tu rol no tiene acceso por RLS.
        </p>
        <Link href="/employees" className={`${buttonVariants()} mt-4`}>
          Volver al directorio
        </Link>
      </div>
    )
  }

  const name =
    `${employee.profile.first_name ?? ""} ${employee.profile.last_name ?? ""}`.trim() ||
    employee.profile.email
  const canManageDocuments = canManageEmployeeDocuments(session.role)
  const canViewDocuments = canManageDocuments || session.userId === employee.profile_id

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <Link href="/employees" className={buttonVariants({ variant: "ghost" })}>
        <ArrowLeft className="mr-2 h-4 w-4" />
        Volver al directorio
      </Link>

      <Card className="border-slate-200 shadow-sm">
        <CardContent className="flex flex-col gap-4 py-5 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <Avatar className="h-14 w-14 border border-slate-200">
              <AvatarFallback className="bg-blue-50 text-blue-700 font-semibold">
                {initials(employee.profile.first_name, employee.profile.last_name, employee.profile.email)}
              </AvatarFallback>
            </Avatar>
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">{name}</h2>
              <p className="text-sm text-slate-500">{employee.profile.email}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <RoleBadge role={employee.role} />
                <StatusDot status={employee.employment_status} />
              </div>
            </div>
          </div>
          <div className="grid gap-2 text-sm text-slate-600 md:text-right">
            <span>{employee.job_title ?? "Sin cargo"}</span>
            <span>{employee.department?.name ?? "Sin departamento"}</span>
            <span>Ingreso: {formatDate(employee.hire_date)}</span>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[1fr_0.95fr]">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg text-slate-900">Ficha laboral</CardTitle>
            <CardDescription>
              {canEdit(session.role)
                ? "Edición mínima real sobre profiles y organization_users."
                : "Vista de datos laborales filtrada por permisos."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {canEdit(session.role) ? (
              <EmployeeEditForm
                employee={employee as EmployeeWithManager}
                departments={departments}
                contractTypes={contractTypes}
              />
            ) : (
              <ReadOnlyProfile employee={employee} />
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card className="border-slate-200 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg text-slate-900">
                <UserRound className="h-5 w-5 text-blue-600" />
                Datos personales
              </CardTitle>
              <CardDescription>Visible según permisos del expediente laboral.</CardDescription>
            </CardHeader>
            <CardContent>
              <PersonalDetails employee={employee} canSeeSensitive={canEdit(session.role) || session.userId === employee.profile_id} />
            </CardContent>
          </Card>

          <Card className="border-slate-200 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg text-slate-900">
                <Phone className="h-5 w-5 text-emerald-600" />
                Emergencia
              </CardTitle>
            </CardHeader>
            <CardContent>
              <EmergencyDetails employee={employee} canSeeSensitive={canEdit(session.role) || session.userId === employee.profile_id} />
            </CardContent>
          </Card>

          <Card className="border-slate-200 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg text-slate-900">
                <CreditCard className="h-5 w-5 text-amber-600" />
                Compensación
              </CardTitle>
            </CardHeader>
            <CardContent>
              <CompensationDetails employee={employee} canSeeSensitive={canEdit(session.role) || session.userId === employee.profile_id} />
            </CardContent>
          </Card>

          <Card className="border-slate-200 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg text-slate-900">
                <CalendarDays className="h-5 w-5 text-blue-600" />
                Asistencia reciente
              </CardTitle>
            </CardHeader>
            <CardContent>
              {(attendanceRes.data ?? []).length === 0 ? (
                <Empty text="Sin marcaciones recientes." />
              ) : (
                <div className="space-y-3">
                  {(attendanceRes.data ?? []).map((log) => (
                    <div key={log.id} className="rounded-lg border border-slate-200 bg-white px-4 py-3">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-medium text-slate-900">{formatDate(log.work_date)}</p>
                          <p className="text-xs text-slate-500">
                            {formatTime(log.clock_in)} - {formatTime(log.clock_out)}
                          </p>
                        </div>
                        <Badge className="bg-slate-100 text-slate-700 hover:bg-slate-100">
                          {statusLabel[log.status] ?? log.status}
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
              <CardTitle className="flex items-center gap-2 text-lg text-slate-900">
                <ClipboardList className="h-5 w-5 text-violet-600" />
                Solicitudes
              </CardTitle>
            </CardHeader>
            <CardContent>
              {(requestsRes.data ?? []).length === 0 ? (
                <Empty text="Sin solicitudes registradas." />
              ) : (
                <div className="space-y-3">
                  {(requestsRes.data ?? []).map((request) => (
                    <div key={request.id} className="rounded-lg border border-slate-200 bg-white px-4 py-3">
                      <div className="flex items-center justify-between gap-3">
                        <TypeBadge type={request.type} />
                        <StatusBadge status={request.status} />
                      </div>
                      <p className="mt-2 text-sm text-slate-700">
                        {formatDateRange(request.start_date, request.end_date)}
                      </p>
                      {request.reason && (
                        <p className="mt-1 text-sm text-slate-500">{request.reason}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Card className="border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg text-slate-900">
            <FileText className="h-5 w-5 text-[color:var(--brand-navy)]" />
            Contratos y documentos
          </CardTitle>
          <CardDescription>
            Contratos laborales, adendas, anexos, certificados y documentos HR almacenados en Supabase Storage.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <EmployeeDocuments
            profileId={employee.profile_id}
            documents={documents}
            canManage={canManageDocuments}
            canView={canViewDocuments}
          />
        </CardContent>
      </Card>
    </div>
  )
}

function ReadOnlyProfile({ employee }: { employee: EmployeeWithManager }) {
  const managerName = employee.manager
    ? `${employee.manager.first_name ?? ""} ${employee.manager.last_name ?? ""}`.trim() || "—"
    : "Dirección"

  return (
    <dl className="grid gap-4 md:grid-cols-2">
      <Field label="Cargo" value={employee.job_title ?? "Sin cargo"} />
      <Field label="Departamento" value={employee.department?.name ?? "Sin departamento"} />
      <Field label="Manager" value={managerName} />
      <Field label="Fecha de ingreso" value={formatDate(employee.hire_date)} />
      <Field label="Fecha de salida" value={formatDate(employee.terminated_at)} />
      <Field label="Modalidad" value={workModalityLabel(employee.details?.work_modality)} />
    </dl>
  )
}

function PersonalDetails({
  employee,
  canSeeSensitive,
}: {
  employee: EmployeeWithManager
  canSeeSensitive: boolean
}) {
  if (!canSeeSensitive) return <Empty text="Datos personales limitados para este rol." />
  const details = employee.details
  if (!details) return <Empty text="Expediente personal aún no registrado." />
  return (
    <dl className="grid gap-4 md:grid-cols-2">
      <Field label="Documento" value={details.identity_document ?? "—"} />
      <Field label="Teléfono personal" value={details.personal_phone ?? "—"} />
      <Field label="Email personal" value={details.personal_email ?? "—"} />
      <Field label="Nacimiento" value={formatDate(details.birth_date)} />
      <Field label="Nacionalidad" value={details.nationality ?? "—"} />
      <Field label="Estado civil" value={maritalStatusLabel(details.marital_status)} />
      <Field label="Dirección" value={details.address ?? "—"} />
    </dl>
  )
}

function EmergencyDetails({
  employee,
  canSeeSensitive,
}: {
  employee: EmployeeWithManager
  canSeeSensitive: boolean
}) {
  if (!canSeeSensitive) return <Empty text="Contacto de emergencia limitado para este rol." />
  const details = employee.details
  if (!details) return <Empty text="Contacto de emergencia no registrado." />
  return (
    <dl className="grid gap-4 md:grid-cols-2">
      <Field label="Contacto" value={details.emergency_contact_name ?? "—"} />
      <Field label="Relación" value={details.emergency_contact_relationship ?? "—"} />
      <Field label="Teléfono" value={details.emergency_phone ?? "—"} />
    </dl>
  )
}

function CompensationDetails({
  employee,
  canSeeSensitive,
}: {
  employee: EmployeeWithManager
  canSeeSensitive: boolean
}) {
  if (!canSeeSensitive) return <Empty text="Compensación limitada para este rol." />
  const compensation = employee.compensation
  const details = employee.details
  const money = new Intl.NumberFormat("es-EC", { style: "currency", currency: "USD" })
  return (
    <dl className="grid gap-4 md:grid-cols-2">
      <Field label="Salario base" value={compensation ? money.format(compensation.base_salary_monthly) : "No configurado"} />
      <Field label="Tipo payroll" value={contractTypeLabel(compensation?.contract_type)} />
      <Field label="Contrato legal" value={compensation?.ecuador_contract_type ?? "No configurado"} />
      <Field label="Inicio contrato" value={formatDate(compensation?.contract_starts_on ?? employee.hire_date)} />
      <Field label="Fin contrato" value={formatDate(compensation?.contract_ends_on ?? employee.terminated_at)} />
      <Field label="Forma de pago" value={paymentMethodLabel(details?.payment_method)} />
      <Field label="Banco" value={details?.bank_name ?? "—"} />
      <Field label="Cuenta" value={details?.bank_account_number ?? "—"} />
      <Field label="Observaciones HR" value={employee.hrPrivate?.hr_observations ?? "—"} />
    </dl>
  )
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 text-sm text-slate-900">{value}</dd>
    </div>
  )
}

function Empty({ text }: { text: string }) {
  return (
    <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
      {text}
    </div>
  )
}

function workModalityLabel(value: string | null | undefined) {
  const labels: Record<string, string> = {
    onsite: "Presencial",
    remote: "Remota",
    hybrid: "Híbrida",
    field: "Campo",
  }
  return value ? labels[value] ?? value : "—"
}

function maritalStatusLabel(value: string | null | undefined) {
  const labels: Record<string, string> = {
    single: "Soltero/a",
    married: "Casado/a",
    divorced: "Divorciado/a",
    widowed: "Viudo/a",
    domestic_partnership: "Unión de hecho",
    other: "Otro",
  }
  return value ? labels[value] ?? value : "—"
}

function paymentMethodLabel(value: string | null | undefined) {
  const labels: Record<string, string> = {
    bank_transfer: "Transferencia bancaria",
    cash: "Efectivo",
    check: "Cheque",
    other: "Otro",
  }
  return value ? labels[value] ?? value : "—"
}

function contractTypeLabel(value: string | null | undefined) {
  const labels: Record<string, string> = {
    full_time: "Tiempo completo",
    part_time: "Tiempo parcial",
    contractor: "Servicios / factura",
    intern: "Pasante",
  }
  return value ? labels[value] ?? value : "—"
}
