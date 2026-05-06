"use client"

import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useTransition } from "react"
import { X } from "lucide-react"

import { Button } from "@/components/ui/button"

const selectClass =
  "h-9 rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-700 " +
  "focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"

export function CalendarControls() {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const [pending, startTransition] = useTransition()
  const hasActive = Boolean(params.get("month") || params.get("type"))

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
        defaultValue={params.get("month") ?? ""}
        onChange={(event) => pushParam("month", event.target.value)}
      />
      <select
        className={selectClass}
        defaultValue={params.get("type") ?? "all"}
        onChange={(event) => pushParam("type", event.target.value)}
      >
        <option value="all">Todo</option>
        <option value="event">Eventos internos</option>
        <option value="meeting">Reuniones</option>
        <option value="task">Deadlines de tareas</option>
      </select>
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
  )
}
