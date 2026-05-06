"use client"

import { useRouter, useSearchParams, usePathname } from "next/navigation"
import { useTransition } from "react"
import { X } from "lucide-react"

import { Button } from "@/components/ui/button"

const selectClass =
  "h-9 rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-700 " +
  "focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"

const statusOpts = [
  { value: "pending", label: "Pendientes" },
  { value: "approved", label: "Aprobadas" },
  { value: "rejected", label: "Rechazadas" },
  { value: "cancelled", label: "Canceladas" },
  { value: "all", label: "Todas" },
]

const typeOpts = [
  { value: "all", label: "Todos los tipos" },
  { value: "vacation", label: "Vacaciones" },
  { value: "sick", label: "Médico" },
  { value: "personal", label: "Personal" },
  { value: "remote", label: "Remoto" },
  { value: "unpaid", label: "Sin goce" },
  { value: "other", label: "Otro" },
]

export function InboxFilters() {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const [pending, startT] = useTransition()

  function push(key: string, value: string) {
    const next = new URLSearchParams(params.toString())
    if (!value || value === "all") next.delete(key)
    else next.set(key, value)
    startT(() => router.replace(`${pathname}?${next.toString()}`, { scroll: false }))
  }

  const hasActive =
    !!params.get("type") ||
    !!params.get("from") ||
    !!params.get("to") ||
    (params.get("status") && params.get("status") !== "pending")

  return (
    <div className="flex flex-col md:flex-row md:items-center gap-3">
      <select
        className={selectClass}
        defaultValue={params.get("status") ?? "pending"}
        onChange={(e) => push("status", e.target.value)}
      >
        {statusOpts.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>

      <select
        className={selectClass}
        defaultValue={params.get("type") ?? "all"}
        onChange={(e) => push("type", e.target.value)}
      >
        {typeOpts.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>

      <div className="flex items-center gap-2">
        <input
          type="date"
          className={selectClass}
          defaultValue={params.get("from") ?? ""}
          onChange={(e) => push("from", e.target.value)}
          aria-label="Desde"
        />
        <span className="text-xs text-slate-400">→</span>
        <input
          type="date"
          className={selectClass}
          defaultValue={params.get("to") ?? ""}
          onChange={(e) => push("to", e.target.value)}
          aria-label="Hasta"
        />
      </div>

      {hasActive && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => startT(() => router.replace(pathname, { scroll: false }))}
          disabled={pending}
        >
          <X className="h-4 w-4 mr-1" />
          Limpiar
        </Button>
      )}
    </div>
  )
}
