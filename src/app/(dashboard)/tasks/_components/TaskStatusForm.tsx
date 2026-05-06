"use client"

import { useTransition } from "react"

import { updateTaskStatus } from "../actions"
import type { TaskStatus } from "@/lib/tasks/queries"

const selectClass =
  "h-8 rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-700 " +
  "focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"

export function TaskStatusForm({ taskId, status }: { taskId: string; status: TaskStatus }) {
  const [pending, startTransition] = useTransition()

  return (
    <form>
      <input type="hidden" name="task_id" value={taskId} />
      <select
        name="status"
        className={selectClass}
        defaultValue={status}
        disabled={pending}
        onChange={(event) => {
          const formData = new FormData(event.currentTarget.form ?? undefined)
          formData.set("status", event.target.value)
          startTransition(() => {
            void updateTaskStatus(formData)
          })
        }}
      >
        <option value="todo">Por hacer</option>
        <option value="in_progress">En progreso</option>
        <option value="blocked">Bloqueada</option>
        <option value="done">Completada</option>
        <option value="cancelled">Cancelada</option>
      </select>
    </form>
  )
}
