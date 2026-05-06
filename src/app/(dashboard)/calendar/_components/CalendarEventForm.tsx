"use client"

import { useActionState } from "react"
import type { ReactNode } from "react"
import { Loader2, Save } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  createCalendarEvent,
  updateCalendarEvent,
  type CalendarActionState,
} from "../actions"
import type { CalendarEventRow } from "@/lib/calendar/queries"

const initialState: CalendarActionState = { ok: false, message: "" }

const selectClass =
  "h-9 rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-700 " +
  "focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"

export function CalendarEventForm({ event }: { event?: CalendarEventRow }) {
  const action = event ? updateCalendarEvent : createCalendarEvent
  const [state, formAction, pending] = useActionState(action, initialState)
  const date = event?.starts_at.slice(0, 10)
  const startTime = event ? new Date(event.starts_at).toTimeString().slice(0, 5) : "09:00"
  const endTime = event ? new Date(event.ends_at).toTimeString().slice(0, 5) : "10:00"

  return (
    <form action={formAction} className="space-y-4">
      {event && <input type="hidden" name="event_id" value={event.id} />}
      <Field label="Título">
        <Input name="title" required minLength={3} defaultValue={event?.title ?? ""} placeholder="Recordatorio interno" />
      </Field>
      <Field label="Descripción">
        <textarea
          name="description"
          rows={3}
          defaultValue={event?.description ?? ""}
          className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          placeholder="Notas, contexto o instrucciones"
        />
      </Field>
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Tipo">
          <select name="event_type" className={selectClass} defaultValue={event?.event_type ?? "internal"}>
            <option value="internal">Evento interno</option>
            <option value="organization">Organizacional</option>
            <option value="reminder">Recordatorio</option>
            <option value="deadline">Deadline</option>
            <option value="holiday">Feriado</option>
          </select>
        </Field>
        <Field label="Fecha">
          <Input name="date" type="date" required defaultValue={date ?? new Date().toISOString().slice(0, 10)} />
        </Field>
        <Field label="Inicio">
          <Input name="start_time" type="time" defaultValue={startTime} />
        </Field>
        <Field label="Fin">
          <Input name="end_time" type="time" defaultValue={endTime} />
        </Field>
      </div>
      <Field label="Ubicación">
        <Input name="location" defaultValue={event?.location ?? ""} placeholder="Oficina, remoto, sala" />
      </Field>
      <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
        <input type="checkbox" name="all_day" defaultChecked={event?.all_day ?? false} className="h-4 w-4 rounded border-slate-300 text-blue-600" />
        Todo el día
      </label>
      {state.message && (
        <div className={state.ok ? "rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700" : "rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"}>
          {state.message}
        </div>
      )}
      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {event ? "Guardar" : "Crear evento"}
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
