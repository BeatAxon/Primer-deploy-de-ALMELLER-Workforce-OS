"use client"

import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useTransition } from "react"
import { X } from "lucide-react"

import { Button } from "@/components/ui/button"
import type { AssignableUser } from "@/lib/tasks/queries"

const selectClass =
  "h-9 rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-700 " +
  "focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"

export function TaskFilters({ users }: { users: AssignableUser[] }) {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const [pending, startTransition] = useTransition()
  const hasActive = Boolean(params.get("assigned") || params.get("status") || params.get("priority") || params.get("due"))

  function pushParam(key: string, value: string) {
    const next = new URLSearchParams(params.toString())
    if (!value || value === "all") next.delete(key)
    else next.set(key, value)
    startTransition(() => router.replace(`${pathname}?${next.toString()}`, { scroll: false }))
  }

  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-center">
      <select className={selectClass} defaultValue={params.get("assigned") ?? "all"} onChange={(event) => pushParam("assigned", event.target.value)}>
        <option value="all">Todos los asignados</option>
        <option value="me">Mis tareas</option>
        {users.map((user) => (
          <option key={user.profile_id} value={user.profile_id}>
            {user.name}
          </option>
        ))}
      </select>

      <select className={selectClass} defaultValue={params.get("status") ?? "all"} onChange={(event) => pushParam("status", event.target.value)}>
        <option value="all">Todos los estados</option>
        <option value="todo">Por hacer</option>
        <option value="in_progress">En progreso</option>
        <option value="blocked">Bloqueada</option>
        <option value="done">Completada</option>
        <option value="cancelled">Cancelada</option>
      </select>

      <select className={selectClass} defaultValue={params.get("priority") ?? "all"} onChange={(event) => pushParam("priority", event.target.value)}>
        <option value="all">Todas las prioridades</option>
        <option value="low">Baja</option>
        <option value="medium">Media</option>
        <option value="high">Alta</option>
        <option value="urgent">Urgente</option>
      </select>

      <select className={selectClass} defaultValue={params.get("due") ?? "all"} onChange={(event) => pushParam("due", event.target.value)}>
        <option value="all">Todas las fechas</option>
        <option value="overdue">Vencidas</option>
        <option value="today">Hoy</option>
        <option value="week">Próximos 7 días</option>
        <option value="none">Sin fecha</option>
      </select>

      {hasActive && (
        <Button type="button" variant="ghost" size="sm" disabled={pending} onClick={() => startTransition(() => router.replace(pathname, { scroll: false }))}>
          <X className="h-4 w-4" />
          Limpiar
        </Button>
      )}
    </div>
  )
}
