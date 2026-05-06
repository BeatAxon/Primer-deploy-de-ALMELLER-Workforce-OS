import Link from "next/link"
import type { ComponentType } from "react"
import { ArrowUpRight, Banknote, Clock3, FileSpreadsheet, ShieldAlert, Users } from "lucide-react"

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
import { requireMembership } from "@/lib/auth/session"
import { getPayrollData } from "@/lib/payroll/queries"
import { PayrollFilters } from "./_components/PayrollFilters"

export const dynamic = "force-dynamic"

type SearchParams = Promise<{
  period?: string
  department?: string
  employee?: string
  status?: string
}>

const money = new Intl.NumberFormat("es-EC", {
  style: "currency",
  currency: "USD",
})

export default async function PayrollPage({ searchParams }: { searchParams: SearchParams }) {
  await requireMembership()
  const sp = await searchParams
  const dataset = await getPayrollData({
    period: sp.period,
    departmentId: sp.department ?? "all",
    employeeId: sp.employee ?? "all",
    status: (sp.status ?? "active") as "active" | "on_leave" | "suspended" | "terminated" | "all",
  })
  const exportParams = new URLSearchParams()
  exportParams.set("period", dataset.period.key)
  if (sp.department) exportParams.set("department", sp.department)
  if (sp.employee) exportParams.set("employee", sp.employee)
  if (sp.status) exportParams.set("status", sp.status)

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Nómina</h2>
          <p className="text-slate-500">
            Cálculo real por período usando compensación salarial y asistencia registrada.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary" className="w-fit">Período {dataset.period.key}</Badge>
          <Badge className="w-fit bg-[color:var(--brand-gold-soft)] text-[color:var(--brand-navy)] hover:bg-[color:var(--brand-gold-soft)]">
            {statusLabel(sp.status ?? "active")}
          </Badge>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <SummaryCard icon={Users} label="Colaboradores" value={`${dataset.summary.employees}`} detail={`${dataset.summary.configuredEmployees} con salario configurado`} />
        <SummaryCard icon={Clock3} label="Horas trabajadas" value={dataset.summary.workedHours.toFixed(2)} detail={`${dataset.summary.overtimeHours.toFixed(2)} horas extra`} />
        <SummaryCard icon={ShieldAlert} label="Costo patronal IESS" value={money.format(dataset.summary.employerIessContribution)} detail="Referencia de aporte empleador" />
        <SummaryCard icon={Banknote} label="Neto estimado" value={money.format(dataset.summary.netTotal)} detail={`${money.format(dataset.summary.fixedDiscount)} desc. + IESS/IR`} />
        <SummaryCard icon={FileSpreadsheet} label="Exportación" value="Excel real" detail="Archivo .xlsx generado desde servidor" />
      </div>

      {dataset.supervisorAlerts.length > 0 && (
        <Card className="border-amber-200 bg-amber-50 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg text-amber-950">Alertas para supervisor</CardTitle>
            <CardDescription className="text-amber-800">
              Solo se muestran alertas de colaboradores que te reportan directamente.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 md:grid-cols-2">
            {dataset.supervisorAlerts.map((alert) => (
              <Link
                key={`${alert.profileId}-${alert.kind}`}
                href={`/payroll/${alert.profileId}?period=${dataset.period.key}`}
                className="rounded-lg border border-amber-200 bg-white p-4 transition-colors hover:bg-amber-100/40"
              >
                <div className="text-sm font-semibold text-amber-950">{alert.employeeName}</div>
                <div className="mt-1 text-sm text-amber-800">{alert.message}</div>
                <div className="mt-2 text-xs text-amber-700">
                  Fecha: {alert.dueDate} · {alert.daysRemaining < 0 ? "vencido" : `${alert.daysRemaining} días`}
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>
      )}

      <Card className="border-slate-200 shadow-sm">
        <CardHeader className="space-y-4">
          <div>
            <CardTitle className="text-lg text-slate-900">Cálculo del período</CardTitle>
            <CardDescription>
              Horas extra = horas trabajadas menos horas esperadas del período, con tramo suplementario y extraordinario.
            </CardDescription>
          </div>
          <PayrollFilters
            departments={dataset.departments}
            employees={dataset.visibleEmployees}
            exportHref={`/payroll/export?${exportParams.toString()}`}
          />
        </CardHeader>
        <CardContent>
          {dataset.rows.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-6 py-12 text-center">
              <h3 className="text-base font-semibold text-slate-900">No hay colaboradores para este filtro</h3>
              <p className="mt-1 text-sm text-slate-500">
                Ajusta el período, departamento o empleado para generar la nómina.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Colaborador</TableHead>
                  <TableHead>Departamento</TableHead>
                  <TableHead>Contrato</TableHead>
                  <TableHead>Tipo Ecuador</TableHead>
                  <TableHead>Modalidad</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Base</TableHead>
                  <TableHead className="text-right">Horas</TableHead>
                  <TableHead className="text-right">Extras</TableHead>
                  <TableHead className="text-right">IESS</TableHead>
                  <TableHead className="text-right">Décimos</TableHead>
                  <TableHead className="text-right">Desc./IR</TableHead>
                  <TableHead className="text-right">Neto</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {dataset.rows.map((row) => (
                  <TableRow key={row.employee.profile_id}>
                    <TableCell>
                      <div className="font-medium text-slate-900">{row.displayName}</div>
                      <div className="text-xs text-slate-500">{row.employee.profile.email}</div>
                    </TableCell>
                    <TableCell>{row.employee.department?.name ?? "Sin departamento"}</TableCell>
                    <TableCell>
                      {row.needsCompensationSetup ? (
                        <Badge variant="destructive">Configurar</Badge>
                      ) : (
                        row.compensation?.payroll_regime === "contractor_invoice"
                          ? "Factura"
                          : contractLabel(row.compensation?.contract_type)
                      )}
                    </TableCell>
                    <TableCell>
                      {contractTypeLabel(dataset.contractTypes, row.compensation?.ecuador_contract_type)}
                    </TableCell>
                    <TableCell>{workModalityLabel(row.employee.work_modality)}</TableCell>
                    <TableCell>
                      <Badge className={employmentStatusClass(row.employee.employment_status)}>
                        {employmentStatusLabel(row.employee.employment_status)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">{money.format(row.calculation.baseSalaryProportional)}</TableCell>
                    <TableCell className="text-right">{row.calculation.workedHours.toFixed(2)}</TableCell>
                    <TableCell className="text-right">{row.calculation.overtimeHours.toFixed(2)}</TableCell>
                    <TableCell className="text-right">{money.format(row.calculation.employeeIessContribution)}</TableCell>
                    <TableCell className="text-right">
                      {money.format(row.calculation.thirteenthAccrual + row.calculation.fourteenthAccrual)}
                    </TableCell>
                    <TableCell className="text-right">
                      {money.format(row.calculation.fixedDiscount + row.calculation.incomeTaxWithholding + row.calculation.contractorTaxWithholding)}
                    </TableCell>
                    <TableCell className="text-right font-semibold text-slate-900">
                      {money.format(row.calculation.netTotal)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Link
                        href={`/payroll/${row.employee.profile_id}?period=${dataset.period.key}`}
                        className="inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-700"
                      >
                        Detalle
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function SummaryCard({
  icon: Icon,
  label,
  value,
  detail,
}: {
  icon: ComponentType<{ className?: string }>
  label: string
  value: string
  detail: string
}) {
  return (
    <Card className="border-slate-200 shadow-sm">
      <CardContent className="flex items-start gap-3 p-5">
        <div className="rounded-lg bg-slate-900 p-2 text-white">
          <Icon className="h-4 w-4" />
        </div>
        <div>
          <p className="text-sm text-slate-500">{label}</p>
          <p className="mt-1 text-xl font-semibold tracking-tight text-slate-900">{value}</p>
          <p className="mt-1 text-xs text-slate-500">{detail}</p>
        </div>
      </CardContent>
    </Card>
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

function statusLabel(value: string): string {
  const labels: Record<string, string> = {
    active: "Activos",
    on_leave: "De permiso",
    suspended: "Suspendidos",
    terminated: "Desvinculados",
    all: "Todos los estados",
  }
  return labels[value] ?? "Activos"
}

function employmentStatusLabel(value: string): string {
  const labels: Record<string, string> = {
    active: "Activo",
    on_leave: "Permiso",
    suspended: "Suspendido",
    terminated: "Desvinculado",
  }
  return labels[value] ?? value
}

function employmentStatusClass(value: string): string {
  const classes: Record<string, string> = {
    active: "bg-emerald-100 text-emerald-800 hover:bg-emerald-100",
    on_leave: "bg-amber-100 text-amber-800 hover:bg-amber-100",
    suspended: "bg-orange-100 text-orange-800 hover:bg-orange-100",
    terminated: "bg-slate-100 text-slate-700 hover:bg-slate-100",
  }
  return classes[value] ?? "bg-slate-100 text-slate-700 hover:bg-slate-100"
}
