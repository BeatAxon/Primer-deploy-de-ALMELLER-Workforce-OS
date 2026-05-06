import { NextRequest } from "next/server"

import { exportResponse, type ExportReport } from "@/lib/export/reports"
import { getPayrollData } from "@/lib/payroll/queries"
import { requireMembership } from "@/lib/auth/session"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  await requireMembership()
  const params = request.nextUrl.searchParams
  const format = params.get("format") === "pdf" ? "pdf" : "xlsx"
  const dataset = await getPayrollData({
    period: params.get("period"),
    departmentId: params.get("department") ?? "all",
    employeeId: params.get("employee") ?? "all",
    status: (params.get("status") ?? "active") as "active" | "on_leave" | "suspended" | "terminated" | "all",
  })

  const columns = [
    "Empleado",
    "Email",
    "Departamento",
    "Cargo",
    "Estado laboral",
    "Modalidad",
    "Contrato",
    "Régimen",
    "Tipo legal Ecuador",
    "Inicio contrato",
    "Fin prueba",
    "Fin contrato",
    "Salario mensual",
    "Base proporcional",
    "Horas esperadas",
    "Horas trabajadas",
    "Horas extra",
    "Horas suplementarias",
    "Horas extraordinarias",
    "Valor extras",
    "Base IESS",
    "Aporte personal IESS",
    "Aporte patronal IESS",
    "Décimo tercero ref.",
    "Décimo cuarto ref.",
    "Fondo reserva",
    "Bono fijo",
    "Descuento fijo",
    "Retención IR",
    "Retención factura",
    "Neto estimado",
  ]
  const rows = dataset.rows.map((row) => [
    row.displayName,
    row.employee.profile.email,
    row.employee.department?.name ?? "Sin departamento",
    row.employee.job_title ?? "",
    employmentStatusLabel(row.employee.employment_status),
    workModalityLabel(row.employee.work_modality),
    row.compensation?.contract_type ?? "sin_configurar",
    row.compensation?.payroll_regime ?? "employee",
    row.compensation?.ecuador_contract_type ?? "indefinite",
    row.compensation?.contract_starts_on ?? row.employee.hire_date ?? "",
    row.compensation?.probation_ends_on ?? "",
    row.compensation?.contract_ends_on ?? "",
    row.compensation?.base_salary_monthly ?? 0,
    row.calculation.baseSalaryProportional,
    row.calculation.expectedHours,
    row.calculation.workedHours,
    row.calculation.overtimeHours,
    row.calculation.supplementaryOvertimeHours,
    row.calculation.extraordinaryOvertimeHours,
    row.calculation.overtimeAmount,
    row.calculation.iessBase,
    row.calculation.employeeIessContribution,
    row.calculation.employerIessContribution,
    row.calculation.thirteenthAccrual,
    row.calculation.fourteenthAccrual,
    row.calculation.reserveFundAmount,
    row.calculation.fixedBonus,
    row.calculation.fixedDiscount,
    row.calculation.incomeTaxWithholding,
    row.calculation.contractorTaxWithholding,
    row.calculation.netTotal,
  ])

  const report: ExportReport = {
    title: `ALMELLER - reporte de nómina ${dataset.period.key}`,
    sheetName: `Nomina ${dataset.period.key}`,
    organization: "ALMELLER Workforce OS",
    filename: `almeller-payroll-${dataset.period.key}`,
    subtitle: "Cálculo operativo desde compensación, asistencia, horas extra e impuestos configurados.",
    summary: [
      { label: "Colaboradores", value: String(dataset.summary.employees) },
      { label: "Salarios configurados", value: `${dataset.summary.configuredEmployees}/${dataset.summary.employees}` },
      { label: "Horas trabajadas", value: dataset.summary.workedHours.toFixed(2) },
      { label: "Neto estimado", value: `$${dataset.summary.netTotal.toFixed(2)}` },
      { label: "Aporte patronal IESS ref.", value: `$${dataset.summary.employerIessContribution.toFixed(2)}` },
      { label: "Horas extra", value: dataset.summary.overtimeHours.toFixed(2) },
    ],
    columns,
    rows,
  }

  return exportResponse(report, format)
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
