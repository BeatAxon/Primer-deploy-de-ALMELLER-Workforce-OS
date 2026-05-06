import { CheckCircle2, CircleDot, Clock3, ListChecks, UserCheck } from "lucide-react"
import type { ComponentType } from "react"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { requireMembership } from "@/lib/auth/session"
import {
  listTasks,
  profileName,
  type TaskFilters as TaskFiltersType,
  type TaskPriority,
  type TaskRow,
  type TaskStatus,
} from "@/lib/tasks/queries"
import { CreateTaskForm } from "./_components/CreateTaskForm"
import { TaskFilters } from "./_components/TaskFilters"
import { TaskStatusForm } from "./_components/TaskStatusForm"

export const dynamic = "force-dynamic"

type SearchParams = Promise<{
  assigned?: string
  status?: string
  priority?: string
  due?: string
}>

const statuses: TaskStatus[] = ["todo", "in_progress", "blocked", "done", "cancelled"]
const priorities: TaskPriority[] = ["low", "medium", "high", "urgent"]

export default async function TasksPage({ searchParams }: { searchParams: SearchParams }) {
  await requireMembership()
  const sp = await searchParams
  const filters: TaskFiltersType = {
    assignedTo: sp.assigned || "all",
    status: sp.status && statuses.includes(sp.status as TaskStatus) ? (sp.status as TaskStatus) : "all",
    priority: sp.priority && priorities.includes(sp.priority as TaskPriority) ? (sp.priority as TaskPriority) : "all",
    due: ["overdue", "today", "week", "none"].includes(sp.due ?? "") ? (sp.due as TaskFiltersType["due"]) : "all",
  }
  const dataset = await listTasks(filters)

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Tareas</h2>
        <p className="text-slate-500">
          Asignación operativa real por usuario, equipo y estado dentro del tenant activo.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Summary icon={ListChecks} label="Total visible" value={dataset.summary.total} />
        <Summary icon={UserCheck} label="Mis tareas" value={dataset.summary.mine} />
        <Summary icon={CircleDot} label="Abiertas" value={dataset.summary.open} />
        <Summary icon={Clock3} label="Vencidas" value={dataset.summary.overdue} />
      </div>

      <div className={dataset.canCreate ? "grid gap-6 xl:grid-cols-[0.78fr_1.22fr]" : "grid gap-6"}>
        {dataset.canCreate && (
          <Card className="border-slate-200 shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg text-slate-900">Crear tarea</CardTitle>
              <CardDescription>
                Asignaciones con responsable, prioridad y fecha límite. Managers trabajan sobre su equipo directo.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <CreateTaskForm users={dataset.assignableUsers} />
            </CardContent>
          </Card>
        )}

        <Card className="border-slate-200 shadow-sm">
          <CardHeader className="space-y-4">
            <div>
              <CardTitle className="text-lg text-slate-900">Bandeja de tareas</CardTitle>
              <CardDescription>
                {dataset.rows.length === 0 ? "No hay tareas para los filtros actuales." : `${dataset.rows.length} tareas visibles.`}
              </CardDescription>
            </div>
            <TaskFilters users={dataset.assignableUsers} />
          </CardHeader>
          <CardContent>
            {dataset.rows.length === 0 ? (
              <Empty />
            ) : (
              <TaskTable rows={dataset.rows} />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function TaskTable({ rows }: { rows: TaskRow[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Tarea</TableHead>
          <TableHead>Asignado</TableHead>
          <TableHead>Prioridad</TableHead>
          <TableHead>Estado</TableHead>
          <TableHead>Fecha límite</TableHead>
          <TableHead>Asignó</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((task) => (
          <TableRow key={task.id}>
            <TableCell className="max-w-[320px] whitespace-normal">
              <div className="font-medium text-slate-900">{task.title}</div>
              {task.description && (
                <div className="mt-1 line-clamp-2 text-xs text-slate-500">{task.description}</div>
              )}
            </TableCell>
            <TableCell>{profileName(task.assignee)}</TableCell>
            <TableCell><PriorityBadge priority={task.priority} /></TableCell>
            <TableCell>
              <div className="flex items-center gap-2">
                <StatusBadge status={task.status} />
                <TaskStatusForm taskId={task.id} status={task.status} />
              </div>
            </TableCell>
            <TableCell>{formatDate(task.due_date)}</TableCell>
            <TableCell>{profileName(task.assigner)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

function Summary({
  icon: Icon,
  label,
  value,
}: {
  icon: ComponentType<{ className?: string }>
  label: string
  value: number
}) {
  return (
    <Card className="border-slate-200 shadow-sm">
      <CardContent className="flex items-start gap-3 p-5">
        <div className="rounded-lg bg-brand-navy p-2 text-white ring-1 ring-brand-gold/20">
          <Icon className="h-4 w-4" />
        </div>
        <div>
          <p className="text-sm text-slate-500">{label}</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">{value}</p>
        </div>
      </CardContent>
    </Card>
  )
}

function PriorityBadge({ priority }: { priority: TaskPriority }) {
  const className = {
    low: "bg-slate-100 text-slate-700 hover:bg-slate-100",
    medium: "bg-blue-100 text-blue-800 hover:bg-blue-100",
    high: "bg-amber-100 text-amber-800 hover:bg-amber-100",
    urgent: "bg-red-100 text-red-800 hover:bg-red-100",
  }[priority]
  const label = { low: "Baja", medium: "Media", high: "Alta", urgent: "Urgente" }[priority]
  return <Badge className={className}>{label}</Badge>
}

function StatusBadge({ status }: { status: TaskStatus }) {
  const className = {
    todo: "bg-slate-100 text-slate-700 hover:bg-slate-100",
    in_progress: "bg-blue-100 text-blue-800 hover:bg-blue-100",
    blocked: "bg-orange-100 text-orange-800 hover:bg-orange-100",
    done: "bg-emerald-100 text-emerald-800 hover:bg-emerald-100",
    cancelled: "bg-zinc-100 text-zinc-600 hover:bg-zinc-100",
  }[status]
  const label = {
    todo: "Por hacer",
    in_progress: "En progreso",
    blocked: "Bloqueada",
    done: "Completada",
    cancelled: "Cancelada",
  }[status]
  return <Badge className={className}>{label}</Badge>
}

function formatDate(date: string | null): string {
  if (!date) return "Sin fecha"
  return new Date(`${date}T00:00:00`).toLocaleDateString("es-EC", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })
}

function Empty() {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 ring-1 ring-emerald-100">
        <CheckCircle2 className="h-7 w-7 text-emerald-600" />
      </div>
      <p className="max-w-md text-sm text-slate-500">
        Esta bandeja está despejada con los filtros actuales. Puedes ampliar el período o crear una asignación nueva.
      </p>
    </div>
  )
}
