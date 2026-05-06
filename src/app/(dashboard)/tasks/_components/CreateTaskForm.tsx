"use client"

import { useActionState } from "react"
import type { ReactNode } from "react"
import { Loader2, Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { createTask, type TaskActionState } from "../actions"
import type { AssignableUser } from "@/lib/tasks/queries"

const initialState: TaskActionState = { ok: false, message: "" }

const selectClass =
  "h-9 rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-700 " +
  "focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"

export function CreateTaskForm({ users }: { users: AssignableUser[] }) {
  const [state, formAction, pending] = useActionState(createTask, initialState)

  return (
    <form action={formAction} className="space-y-4">
      <Field label="Título">
        <Input name="title" required minLength={3} placeholder="Preparar onboarding" />
      </Field>

      <Field label="Descripción">
        <textarea
          name="description"
          rows={4}
          placeholder="Contexto, entregable esperado o notas internas"
          className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
        />
      </Field>

      <div className="grid gap-4 md:grid-cols-3">
        <Field label="Asignar a">
          <select name="assigned_to" required className={selectClass} defaultValue="">
            <option value="" disabled>Seleccionar</option>
            {users.map((user) => (
              <option key={user.profile_id} value={user.profile_id}>
                {user.name}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Prioridad">
          <select name="priority" className={selectClass} defaultValue="medium">
            <option value="low">Baja</option>
            <option value="medium">Media</option>
            <option value="high">Alta</option>
            <option value="urgent">Urgente</option>
          </select>
        </Field>

        <Field label="Fecha límite">
          <Input name="due_date" type="date" />
        </Field>
      </div>

      {state.message && (
        <div className={state.ok ? "rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700" : "rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"}>
          {state.message}
        </div>
      )}

      <div className="flex justify-end">
        <Button type="submit" disabled={pending || users.length === 0}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          Crear tarea
        </Button>
      </div>
    </form>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium uppercase tracking-[0.14em] text-slate-500">{label}</Label>
      {children}
    </div>
  )
}
