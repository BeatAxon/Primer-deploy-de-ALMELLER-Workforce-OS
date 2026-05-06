"use client"

import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useTransition } from "react"
import { Download, FileText, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type Option = { id: string; name: string }

const selectClass =
  "h-9 rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-700 " +
  "focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"

export function PayrollFilters({
  departments,
  employees,
  exportHref,
}: {
  departments: Option[]
  employees: Option[]
  exportHref: string
}) {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const [pending, startTransition] = useTransition()
  const hasActive = Boolean(params.get("period") || params.get("department") || params.get("employee") || params.get("status"))

  function pushParam(key: string, value: string) {
    const next = new URLSearchParams(params.toString())
    if (!value || value === "all") next.delete(key)
    else next.set(key, value)
    startTransition(() => router.replace(`${pathname}?${next.toString()}`, { scroll: false }))
  }

  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-center">
      <input
        type="month"
        className={selectClass}
        defaultValue={params.get("period") ?? ""}
        onChange={(event) => pushParam("period", event.target.value)}
      />

      <select
        className={selectClass}
        defaultValue={params.get("department") ?? "all"}
        onChange={(event) => pushParam("department", event.target.value)}
      >
        <option value="all">Todos los departamentos</option>
        {departments.map((department) => (
          <option key={department.id} value={department.id}>
            {department.name}
          </option>
        ))}
      </select>

      <select
        className={selectClass}
        defaultValue={params.get("status") ?? "active"}
        onChange={(event) => pushParam("status", event.target.value)}
      >
        <option value="active">Activos</option>
        <option value="on_leave">De permiso</option>
        <option value="suspended">Suspendidos</option>
        <option value="terminated">Desvinculados</option>
        <option value="all">Todos los estados</option>
      </select>

      <select
        className={selectClass}
        defaultValue={params.get("employee") ?? "all"}
        onChange={(event) => pushParam("employee", event.target.value)}
      >
        <option value="all">Todos los colaboradores</option>
        {employees.map((employee) => (
          <option key={employee.id} value={employee.id}>
            {employee.name}
          </option>
        ))}
      </select>

      <div className="flex items-center gap-2 md:ml-auto">
        <a
          href={exportHref}
          className={cn(
            "inline-flex h-7 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[0.8rem] font-medium text-slate-700 transition-colors hover:bg-slate-50"
          )}
        >
          <Download className="h-4 w-4" />
          Excel
        </a>
        <a
          href={`${exportHref}&format=pdf`}
          className={cn(
            "inline-flex h-7 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[0.8rem] font-medium text-slate-700 transition-colors hover:bg-slate-50"
          )}
        >
          <FileText className="h-4 w-4" />
          PDF
        </a>

        {hasActive && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={pending}
            onClick={() => startTransition(() => router.replace(pathname, { scroll: false }))}
          >
            <X className="h-4 w-4" />
            Limpiar
          </Button>
        )}
      </div>
    </div>
  )
}
