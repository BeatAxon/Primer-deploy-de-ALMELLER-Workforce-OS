import Link from "next/link"
import { Download, FileText, UserPlus } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { requireMembership } from "@/lib/auth/session"
import {
  listDepartments,
  listEmployees,
  type EmployeeFilters,
  type EmploymentStatus,
  type OrgRole,
} from "@/lib/employees/queries"
import { EmployeesFilters } from "./_components/EmployeesFilters"
import { EmployeesTable } from "./_components/EmployeesTable"

export const dynamic = "force-dynamic"

type SearchParams = Promise<{
  q?: string
  role?: string
  department?: string
  status?: string
}>

const roles: OrgRole[] = ["owner", "admin", "hr_manager", "manager", "employee"]
const statuses: EmploymentStatus[] = ["active", "on_leave", "suspended", "terminated"]

export default async function EmployeesPage({ searchParams }: { searchParams: SearchParams }) {
  const session = await requireMembership()
  const sp = await searchParams

  const filters: EmployeeFilters = {
    q: sp.q,
    role: sp.role && roles.includes(sp.role as OrgRole) ? (sp.role as OrgRole) : "all",
    departmentId: sp.department || "all",
    status:
      sp.status && statuses.includes(sp.status as EmploymentStatus)
        ? (sp.status as EmploymentStatus)
        : "all",
  }

  const [rows, departments] = await Promise.all([
    listEmployees(filters),
    listDepartments(),
  ])
  const canCreate = ["owner", "admin", "hr_manager"].includes(session.role)
  const exportParams = new URLSearchParams()
  if (sp.q) exportParams.set("q", sp.q)
  if (sp.role) exportParams.set("role", sp.role)
  if (sp.department) exportParams.set("department", sp.department)
  if (sp.status) exportParams.set("status", sp.status)
  const xlsxHref = `/employees/export?${new URLSearchParams([...exportParams, ["format", "xlsx"]]).toString()}`
  const pdfHref = `/employees/export?${new URLSearchParams([...exportParams, ["format", "pdf"]]).toString()}`

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Gestión de personal
          </h2>
          <p className="text-slate-500">
            Directorio real de miembros del tenant activo, filtrado por RLS y rol.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={xlsxHref} className={buttonVariants({ variant: "outline" })}>
            <Download className="h-4 w-4" />
            Excel
          </Link>
          <Link href={pdfHref} className={buttonVariants({ variant: "outline" })}>
            <FileText className="h-4 w-4" />
            PDF
          </Link>
          {canCreate && (
            <Link href="/employees/new" className={buttonVariants()}>
              <UserPlus className="h-4 w-4" />
              Nuevo colaborador
            </Link>
          )}
        </div>
      </div>

      <Card className="border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg text-slate-900">Directorio</CardTitle>
          <CardDescription>
            {rows.length === 0
              ? "No hay colaboradores que coincidan con los filtros."
              : `${rows.length} colaboradores visibles.`}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <EmployeesFilters departments={departments} />
          <EmployeesTable rows={rows} />
        </CardContent>
      </Card>
    </div>
  )
}
