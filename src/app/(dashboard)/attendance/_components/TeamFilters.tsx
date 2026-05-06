"use client"

import { useRouter, useSearchParams, usePathname } from "next/navigation"
import { useTransition, useState, useEffect } from "react"
import { Search, X } from "lucide-react"

import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"

const selectClass =
  "h-9 rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-700 " +
  "focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"

const statusOptions: { value: string; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "present", label: "Presente" },
  { value: "late", label: "Atrasado" },
  { value: "remote", label: "Remoto" },
  { value: "on_leave", label: "De permiso" },
  { value: "absent_today", label: "Sin marcar" },
]

export function TeamFilters({
  defaultDate,
  departments,
}: {
  defaultDate: string
  departments: string[]
}) {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const [pending, startTransition] = useTransition()

  const [q, setQ] = useState(params.get("q") ?? "")

  useEffect(() => {
    const t = setTimeout(() => push("q", q), 250)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q])

  function push(key: string, value: string) {
    const next = new URLSearchParams(params.toString())
    if (!value || value === "all") next.delete(key)
    else next.set(key, value)
    startTransition(() => {
      router.replace(`${pathname}?${next.toString()}`, { scroll: false })
    })
  }

  const hasActive =
    !!params.get("q") ||
    (params.get("department") && params.get("department") !== "all") ||
    (params.get("status") && params.get("status") !== "all") ||
    (params.get("date") && params.get("date") !== defaultDate)

  return (
    <div className="flex flex-col md:flex-row md:items-center gap-3">
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Filtrar por empleado, email o cargo…"
          className="pl-9"
        />
      </div>

      <input
        type="date"
        className={selectClass}
        defaultValue={params.get("date") ?? defaultDate}
        onChange={(e) => push("date", e.target.value)}
      />

      <select
        className={selectClass}
        defaultValue={params.get("department") ?? "all"}
        onChange={(e) => push("department", e.target.value)}
      >
        <option value="all">Todas las áreas</option>
        {departments.map((department) => (
          <option key={department} value={department}>{department}</option>
        ))}
      </select>

      <select
        className={selectClass}
        defaultValue={params.get("status") ?? "all"}
        onChange={(e) => push("status", e.target.value)}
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
          onClick={() => {
            setQ("")
            startTransition(() => router.replace(pathname, { scroll: false }))
          }}
          disabled={pending}
        >
          <X className="h-4 w-4 mr-1" />
          Limpiar
        </Button>
      )}
    </div>
  )
}
