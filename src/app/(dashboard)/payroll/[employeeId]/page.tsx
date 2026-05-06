import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, BriefcaseBusiness, Download, ReceiptText } from "lucide-react"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { getPayrollEmployeeDetail } from "@/lib/payroll/queries"
import { CompensationForm } from "../_components/CompensationForm"

export const dynamic = "force-dynamic"

type PageProps = {
  params: Promise<{ employeeId: string }>
  searchParams: Promise<{ period?: string }>
}

const money = new Intl.NumberFormat("es-EC", {
  style: "currency",
  currency: "USD",
})

export default async function PayrollEmployeePage({ params, searchParams }: PageProps) {
  const [{ employeeId }, sp] = await Promise.all([params, searchParams])
  const detail = await getPayrollEmployeeDetail(employeeId, sp.period)
  if (!detail) notFound()

  const { row, period } = detail
  const calc = row.calculation

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <Link
            href={`/payroll?period=${period.key}`}
            className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Volver a nómina
          </Link>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">{row.displayName}</h2>
          <p className="text-slate-500">
            Rol individual del período {period.key} basado en asistencia y compensación configurada.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href={`/payroll/${row.employee.profile_id}/pdf?period=${period.key}`}
            className="inline-flex h-9 w-fit items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            <Download className="h-4 w-4" />
            PDF individual
          </a>
          {(detail.canManage || row.certificateAccessAllowed) && (
            <a
              href={`/payroll/${row.employee.profile_id}/certificate?period=${period.key}`}
              className="inline-flex h-9 w-fit items-center justify-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 text-sm font-medium text-blue-700 transition-colors hover:bg-blue-100"
            >
              <Download className="h-4 w-4" />
              Certificado interno
            </a>
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Metric label="Base proporcional" value={money.format(calc.baseSalaryProportional)} />
        <Metric label="Horas trabajadas" value={`${calc.workedHours.toFixed(2)} / ${calc.expectedHours.toFixed(2)}`} />
        <Metric label="Neto estimado" value={money.format(calc.netTotal)} accent />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg text-slate-900">
              <ReceiptText className="h-5 w-5" />
              Breakdown del cálculo
            </CardTitle>
            <CardDescription>
              Prorrateo por días activos, horas esperadas según jornada semanal y extras por tramos.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {row.needsCompensationSetup && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                Este colaborador aún no tiene datos salariales configurados. El cálculo muestra horas reales con valores monetarios en cero.
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <Line label="Días activos" value={`${calc.activeDays} de ${period.daysInMonth}`} />
              <Line label="Factor de prorrateo" value={`${Math.round(calc.prorationFactor * 100)}%`} />
              <Line label="Horas esperadas" value={calc.expectedHours.toFixed(2)} />
              <Line label="Horas trabajadas" value={calc.workedHours.toFixed(2)} />
              <Line label="Hora referencial" value={money.format(calc.hourlyRate)} />
              <Line label="Base mensual" value={money.format(row.compensation?.base_salary_monthly ?? 0)} />
              <Line label="Extra suplementaria" value={`${calc.supplementaryOvertimeHours.toFixed(2)} / ${money.format(calc.supplementaryOvertimeAmount)}`} />
              <Line label="Extra extraordinaria" value={`${calc.extraordinaryOvertimeHours.toFixed(2)} / ${money.format(calc.extraordinaryOvertimeAmount)}`} />
              <Line label="Base IESS" value={money.format(calc.iessBase)} />
              <Line label="Aporte personal IESS" value={money.format(calc.employeeIessContribution)} />
              <Line label="Aporte patronal IESS" value={money.format(calc.employerIessContribution)} />
              <Line label="Décimo tercero ref." value={money.format(calc.thirteenthAccrual)} />
              <Line label="Décimo cuarto ref." value={money.format(calc.fourteenthAccrual)} />
              <Line label="Fondo reserva mensual" value={money.format(calc.reserveFundAmount)} />
              <Line label="Retención IR" value={money.format(calc.incomeTaxWithholding)} />
              <Line label="Retención factura" value={money.format(calc.contractorTaxWithholding)} />
              <Line label="Bono fijo" value={money.format(calc.fixedBonus)} />
              <Line label="Descuento fijo" value={money.format(calc.fixedDiscount)} />
            </div>

            <div className="rounded-lg bg-slate-950 p-5 text-white">
              <div className="text-sm text-slate-400">Total neto estimado</div>
              <div className="mt-1 text-3xl font-semibold tracking-tight">{money.format(calc.netTotal)}</div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg text-slate-900">
              <BriefcaseBusiness className="h-5 w-5" />
              Datos salariales y contrato
            </CardTitle>
            <CardDescription>
              {detail.canManage ? "Actualiza la compensación base del colaborador." : "Vista de solo lectura según tu rol."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {detail.canManage ? (
              <CompensationForm
                employee={row.employee}
                compensation={row.compensation}
                certificateAccessAllowed={row.certificateAccessAllowed}
                contractTypes={detail.contractTypes}
              />
            ) : (
              <div className="space-y-3 text-sm">
                <Line label="Contrato" value={contractLabel(row.compensation?.contract_type)} />
                <Line label="Contrato Ecuador" value={contractTypeLabel(detail.contractTypes, row.compensation?.ecuador_contract_type)} />
                <Line label="Régimen" value={row.compensation?.payroll_regime === "contractor_invoice" ? "Factura" : "Relación dependencia"} />
                <Line label="Modalidad" value={workModalityLabel(row.employee.work_modality)} />
                <Line label="Jornada semanal" value={`${row.compensation?.weekly_hours ?? 40} h`} />
                <Line label="Salario mensual" value={money.format(row.compensation?.base_salary_monthly ?? 0)} />
                <Line label="Estado laboral" value={employmentStatusLabel(row.employee.employment_status)} />
                <Line label="Fin de prueba" value={row.compensation?.probation_ends_on ?? "No configurado"} />
                <Line label="Fin de contrato" value={row.compensation?.contract_ends_on ?? "No configurado"} />
                <Line label="Notas" value={row.compensation?.notes ?? "Sin observaciones"} />
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg text-slate-900">Historial</CardTitle>
          <CardDescription>Últimos seis períodos calculados desde Supabase.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Período</TableHead>
                <TableHead className="text-right">Horas</TableHead>
                <TableHead className="text-right">Extras</TableHead>
                <TableHead className="text-right">Neto</TableHead>
                <TableHead>Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {detail.history.map((entry) => (
                <TableRow key={entry.period.key}>
                  <TableCell>{entry.period.key}</TableCell>
                  <TableCell className="text-right">{entry.row?.calculation.workedHours.toFixed(2) ?? "0.00"}</TableCell>
                  <TableCell className="text-right">{entry.row?.calculation.overtimeHours.toFixed(2) ?? "0.00"}</TableCell>
                  <TableCell className="text-right font-medium">
                    {money.format(entry.row?.calculation.netTotal ?? 0)}
                  </TableCell>
                  <TableCell>
                    {entry.row?.needsCompensationSetup ? (
                      <Badge variant="destructive">Sin salario</Badge>
                    ) : (
                      <Badge variant="secondary">Calculado</Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}

function Metric({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <Card className={accent ? "border-slate-900 bg-slate-950 text-white shadow-sm" : "border-slate-200 shadow-sm"}>
      <CardContent className="p-5">
        <p className={accent ? "text-sm text-slate-400" : "text-sm text-slate-500"}>{label}</p>
        <p className="mt-1 text-2xl font-semibold tracking-tight">{value}</p>
      </CardContent>
    </Card>
  )
}

function Line({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3">
      <div className="text-xs font-medium uppercase tracking-[0.14em] text-slate-500">{label}</div>
      <div className="mt-1 font-semibold text-slate-900">{value}</div>
    </div>
  )
}

function contractLabel(contract?: string): string {
  const labels: Record<string, string> = {
    full_time: "Tiempo completo",
    part_time: "Tiempo parcial",
    contractor: "Contratista",
    intern: "Práctica",
  }
  return labels[contract ?? ""] ?? "Sin contrato"
}

function contractTypeLabel(contractTypes: Array<{ code: string; label: string }>, code?: string): string {
  return contractTypes.find((contractType) => contractType.code === code)?.label ?? "No configurado"
}

function workModalityLabel(value?: string | null): string {
  const labels: Record<string, string> = {
    onsite: "Presencial",
    hybrid: "Híbrida",
    remote: "Remota",
    field: "Campo",
  }
  return labels[value ?? ""] ?? "No definida"
}

function employmentStatusLabel(value: string): string {
  const labels: Record<string, string> = {
    active: "Activo",
    on_leave: "De permiso",
    suspended: "Suspendido",
    terminated: "Desvinculado",
  }
  return labels[value] ?? value
}
