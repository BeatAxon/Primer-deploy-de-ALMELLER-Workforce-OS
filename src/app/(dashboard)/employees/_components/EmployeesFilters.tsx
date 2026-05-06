"use client"

import { useRouter, useSearchParams, usePathname } from "next/navigation"
import { useTransition, useState, useEffect } from "react"
import { Search, X } from "lucide-react"

import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"

type Dept = { id: string; name: string }

const roleOptions: { value: string; label: string }[] = [
  { value: "all", label: "Todos los roles" },
  { value: "owner", label: "Owner" },
  { value: "admin", label: "Admin" },
  { value: "hr_manager", label: "RR.HH." },
  { value: "manager", label: "Manager" },
  { value: "employee", label: "Empleado" },
]

const statusOptions: { value: string; label: string }[] = [
  { value: "all", label: "Todos los estados" },
  { value: "active", label: "Activo" },
  { value: "on_leave", label: "De permiso" },
  { value: "suspended", label: "Suspendido" },
  { value: "terminated", label: "Desvinculado" },
]

const selectClass =
  "h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 shadow-[0_1px_1px_rgba(7,27,51,0.02)] " +
  "focus:border-brand-gold focus:outline-none focus:ring-3 focus:ring-brand-gold/25"

export function EmployeesFilters({ departments }: { departments: Dept[] }) {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const [pending, startTransition] = useTransition()

  const [q, setQ] = useState(params.get("q") ?? "")

  // Debounce búsqueda por texto.
  useEffect(() => {
    const t = setTimeout(() => {
      pushParam("q", q)
    }, 250)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q])

  function pushParam(key: string, value: string) {
    const next = new URLSearchParams(params.toString())
    if (!value || value === "all") next.delete(key)
    else next.set(key, value)
    startTransition(() => {
      router.replace(`${pathname}?${next.toString()}`, { scroll: false })
    })
  }

  const hasActive = !!(
    params.get("q") ||
    (params.get("role") && params.get("role") !== "all") ||
    (params.get("department") && params.get("department") !== "all") ||
    (params.get("status") && params.get("status") !== "all")
  )

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3 md:flex-row md:items-center">
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar por nombre, email o cargo…"
          className="pl-9"
        />
      </div>

      <select
        className={selectClass}
        defaultValue={params.get("role") ?? "all"}
        onChange={(e) => pushParam("role", e.target.value)}
      >
        {roleOptions.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>

      <select
        className={selectClass}
        defaultValue={params.get("department") ?? "all"}
        onChange={(e) => pushParam("department", e.target.value)}
      >
        <option value="all">Todos los departamentos</option>
        {departments.map((d) => (
          <option key={d.id} value={d.id}>{d.name}</option>
        ))}
      </select>

      <select
        className={selectClass}
        defaultValue={params.get("status") ?? "all"}
        onChange={(e) => pushParam("status", e.target.value)}
      >
        {statusOptions.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>

      {hasActive && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="self-start md:self-auto"
          onClick={() => {
            setQ("")
            startTransition(() => router.replace(pathname, { scroll: false }))
          }}
          disabled={pending}
        >
          <X className="mr-1 h-4 w-4" />
          Limpiar
        </Button>
      )}
    </div>
  )
}
