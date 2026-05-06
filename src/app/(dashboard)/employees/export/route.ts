import { NextRequest } from "next/server"

import { requireMembership } from "@/lib/auth/session"
import {
  listEmployees,
  type EmployeeFilters,
  type EmploymentStatus,
  type OrgRole,
} from "@/lib/employees/queries"
import { exportResponse, type ExportReport, slugDate } from "@/lib/export/reports"

export const dynamic = "force-dynamic"

const roles: OrgRole[] = ["owner", "admin", "hr_manager", "manager", "employee"]
const statuses: EmploymentStatus[] = ["active", "on_leave", "suspended", "terminated"]

export async function GET(request: NextRequest) {
  const session = await requireMembership()
  const params = request.nextUrl.searchParams
  const format = params.get("format") === "pdf" ? "pdf" : "xlsx"
  const filters: EmployeeFilters = {
    q: params.get("q") ?? undefined,
    role: roles.includes(params.get("role") as OrgRole) ? (params.get("role") as OrgRole) : "all",
    departmentId: params.get("department") || "all",
    status: statuses.includes(params.get("status") as EmploymentStatus)
      ? (params.get("status") as EmploymentStatus)
      : "all",
  }
  const rows = await listEmployees(filters)

  const report: ExportReport = {
    title: "Directorio de colaboradores",
    sheetName: "Employees",
    organization: session.organizationId,
    filename: `almeller-employees-${slugDate()}`,
    subtitle: "Miembros visibles del tenant activo, filtrados por rol y RLS.",
    summary: [
      { label: "Registros", value: String(rows.length) },
      { label: "Generado por", value: session.email },
    ],
    columns: [
      "Nombre",
      "Email",
      "Rol",
      "Departamento",
      "Cargo",
      "Manager",
      "Estado laboral",
      "Fecha ingreso",
    ],
    rows: rows.map((row) => [
      `${row.profile.first_name ?? ""} ${row.profile.last_name ?? ""}`.trim() || row.profile.email,
      row.profile.email,
      row.role,
      row.department?.name ?? "Sin departamento",
      row.job_title ?? "",
      row.manager ? `${row.manager.first_name ?? ""} ${row.manager.last_name ?? ""}`.trim() : "Dirección",
      row.employment_status,
      row.hire_date ?? "",
    ]),
  }

  return exportResponse(report, format)
}
