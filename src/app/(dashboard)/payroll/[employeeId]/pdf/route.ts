import { NextRequest } from "next/server"

import { createPayrollPdf } from "@/lib/export/pdf"
import { getPayrollEmployeeDetail } from "@/lib/payroll/queries"

export const dynamic = "force-dynamic"

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
})

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ employeeId: string }> }
) {
  const { employeeId } = await context.params
  const period = request.nextUrl.searchParams.get("period")
  const detail = await getPayrollEmployeeDetail(employeeId, period)
  if (!detail) return new Response("Not found", { status: 404 })

  const row = detail.row
  const calc = row.calculation
  const pdf = createPayrollPdf({
    title: "ALMELLER Workforce OS - Resumen de rol de pago",
    subtitle: "Documento operativo generado desde asistencia, compensación y reglas de nómina registradas en Supabase.",
    employee: `${row.displayName} (${row.employee.profile.email})`,
    period: detail.period.key,
    lines: [
      { label: "Salario base mensual", value: money.format(row.compensation?.base_salary_monthly ?? 0) },
      { label: "Régimen", value: row.compensation?.payroll_regime === "contractor_invoice" ? "Servicios con factura" : "Relación de dependencia" },
      { label: "Contrato Ecuador", value: row.compensation?.ecuador_contract_type ?? "indefinite" },
      { label: "Modalidad", value: workModalityLabel(row.employee.work_modality) },
      { label: "Inicio contrato", value: row.compensation?.contract_starts_on ?? row.employee.hire_date ?? "No configurado" },
      { label: "Fin prueba", value: row.compensation?.probation_ends_on ?? "No configurado" },
      { label: "Fin contrato", value: row.compensation?.contract_ends_on ?? "No configurado" },
      { label: "Días activos", value: `${calc.activeDays} de ${detail.period.daysInMonth}` },
      { label: "Horas esperadas", value: calc.expectedHours.toFixed(2) },
      { label: "Horas trabajadas", value: calc.workedHours.toFixed(2) },
      { label: "Horas extra", value: calc.overtimeHours.toFixed(2) },
      { label: "Extra suplementaria", value: `${calc.supplementaryOvertimeHours.toFixed(2)} / ${money.format(calc.supplementaryOvertimeAmount)}` },
      { label: "Extra extraordinaria", value: `${calc.extraordinaryOvertimeHours.toFixed(2)} / ${money.format(calc.extraordinaryOvertimeAmount)}` },
      { label: "Base proporcional", value: money.format(calc.baseSalaryProportional) },
      { label: "Base IESS", value: money.format(calc.iessBase) },
      { label: "Aporte personal IESS", value: money.format(calc.employeeIessContribution) },
      { label: "Aporte patronal IESS", value: money.format(calc.employerIessContribution) },
      { label: "Décimo tercero ref.", value: money.format(calc.thirteenthAccrual) },
      { label: "Décimo cuarto ref.", value: money.format(calc.fourteenthAccrual) },
      { label: "Fondo reserva mensual", value: money.format(calc.reserveFundAmount) },
      { label: "Retención IR", value: money.format(calc.incomeTaxWithholding) },
      { label: "Retención factura", value: money.format(calc.contractorTaxWithholding) },
      { label: "Bono fijo", value: money.format(calc.fixedBonus) },
      { label: "Descuento fijo", value: money.format(calc.fixedDiscount) },
      { label: "Total neto estimado", value: money.format(calc.netTotal) },
    ],
    footer: "ALMELLER Workforce OS - resumen interno estimado; no reemplaza liquidación contable final.",
  })

  return new Response(new Uint8Array(pdf), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="almeller-payroll-${detail.period.key}-${employeeId}.pdf"`,
      "cache-control": "no-store",
    },
  })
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
