import Link from "next/link"
import { ArrowLeft, UserPlus } from "lucide-react"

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
  listEmployeeContractTypes,
  listEmployees,
  type EmployeeWithManager,
} from "@/lib/employees/queries"
import { EmployeeCreateForm } from "./_components/EmployeeCreateForm"

export const dynamic = "force-dynamic"

function canCreate(role: string) {
  return role === "owner" || role === "admin" || role === "hr_manager"
}

export default async function NewEmployeePage() {
  const session = await requireMembership()
  const [departments, employees, contractTypes] = await Promise.all([
    listDepartments(),
    listEmployees({ status: "active" }),
    listEmployeeContractTypes(),
  ])

  if (!canCreate(session.role)) {
    return (
      <div className="mx-auto max-w-3xl rounded-lg border border-amber-200 bg-amber-50 p-6">
        <h2 className="text-lg font-semibold text-amber-950">No puedes crear colaboradores</h2>
        <p className="mt-2 text-sm text-amber-800">
          El alta de usuarios está limitada a owner, admin y RR.HH.
        </p>
        <Link href="/employees" className={`${buttonVariants()} mt-4`}>
          Volver al directorio
        </Link>
      </div>
    )
  }

  const managers = employees.filter((employee) =>
    ["owner", "admin", "hr_manager", "manager"].includes(employee.role)
  )

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Link href="/employees" className={buttonVariants({ variant: "ghost" })}>
        <ArrowLeft className="mr-2 h-4 w-4" />
        Volver al directorio
      </Link>

      <Card className="border-slate-200 shadow-sm">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-slate-950 p-2 text-white">
              <UserPlus className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-xl text-slate-900">Alta corporativa de colaborador</CardTitle>
              <CardDescription>
                Crea el usuario en Supabase Auth, envía invitación y deja listo el expediente laboral inicial.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <EmployeeCreateForm
            departments={departments}
            managers={managers as EmployeeWithManager[]}
            currentRole={session.role}
            contractTypes={contractTypes}
          />
        </CardContent>
      </Card>
    </div>
  )
}
