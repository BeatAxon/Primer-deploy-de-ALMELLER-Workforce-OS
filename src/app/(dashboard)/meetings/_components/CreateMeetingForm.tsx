"use client"

import { useActionState, useEffect, useRef, useState } from "react"
import { AlertCircle, CheckCircle2, CalendarPlus, Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { createMeeting, type ActionState } from "../actions"

const initial: ActionState = { ok: false, error: null }

const selectClass =
  "h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-700 " +
  "focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"

function todayISO() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

type Invitee = { profile_id: string; name: string; email: string }

export function CreateMeetingForm({
  invitees,
  currentUserId,
}: {
  invitees: Invitee[]
  currentUserId: string
}) {
  const [state, formAction, pending] = useActionState(createMeeting, initial)
  const [filter, setFilter] = useState("")
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset()
      setSelected(new Set())
      setFilter("")
    }
  }, [state.ok])

  const others = invitees.filter((i) => i.profile_id !== currentUserId)
  const filtered = others.filter((i) => {
    if (!filter.trim()) return true
    const q = filter.toLowerCase()
    return i.name.toLowerCase().includes(q) || i.email.toLowerCase().includes(q)
  })

  function toggle(id: string) {
    setSelected((s) => {
      const next = new Set(s)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <form ref={formRef} action={formAction} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="title" className="text-slate-700">Título</Label>
        <Input id="title" name="title" required minLength={3} placeholder="Ej. Revisión semanal de operaciones" disabled={pending} />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="description" className="text-slate-700">Descripción / agenda</Label>
        <textarea
          id="description"
          name="description"
          disabled={pending}
          placeholder="Agenda, objetivos, temas…"
          className="min-h-20 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
        />
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="date">Fecha</Label>
          <Input id="date" name="date" type="date" defaultValue={todayISO()} required disabled={pending} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="start_time">Inicio</Label>
          <Input id="start_time" name="start_time" type="time" defaultValue="10:00" required disabled={pending} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="end_time">Término</Label>
          <Input id="end_time" name="end_time" type="time" defaultValue="10:45" required disabled={pending} />
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="provider">Proveedor</Label>
          <select id="provider" name="provider" defaultValue="internal" disabled={pending} className={selectClass}>
            <option value="internal">Interno / Presencial</option>
            <option value="google">Google Meet</option>
            <option value="microsoft">Microsoft Teams</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="location">Ubicación</Label>
          <Input id="location" name="location" placeholder="Sala o lugar físico" disabled={pending} />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="external_event_url">Enlace externo (opcional)</Label>
        <Input
          id="external_event_url"
          name="external_event_url"
          type="url"
          placeholder="https://meet.google.com/… o https://teams.microsoft.com/…"
          disabled={pending}
        />
        <p className="text-[11px] text-slate-500">
          Por ahora se pega manualmente. En una fase posterior, al autorizar Google Workspace o Microsoft 365, el enlace se creará automáticamente.
        </p>
      </div>

      <div className="space-y-1.5">
        <Label>Participantes</Label>
        <Input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filtrar por nombre o email…"
          disabled={pending}
        />
        <div className="max-h-40 overflow-y-auto rounded-md border border-slate-200 bg-white divide-y divide-slate-100">
          {filtered.length === 0 ? (
            <div className="text-xs text-slate-500 px-3 py-2">Sin coincidencias.</div>
          ) : (
            filtered.map((i) => (
              <label key={i.profile_id} className="flex items-center gap-2 px-3 py-1.5 text-sm cursor-pointer hover:bg-slate-50">
                <input
                  type="checkbox"
                  name="participants"
                  value={i.profile_id}
                  checked={selected.has(i.profile_id)}
                  onChange={() => toggle(i.profile_id)}
                  disabled={pending}
                  className="rounded border-slate-300"
                />
                <span className="text-slate-800 flex-1 truncate">{i.name}</span>
                <span className="text-xs text-slate-400 truncate">{i.email}</span>
              </label>
            ))
          )}
        </div>
        <p className="text-[11px] text-slate-500">
          Serás agregado como organizador automáticamente. {selected.size} seleccionados.
        </p>
      </div>

      {state.error && (
        <div className="flex items-start gap-2 rounded-md bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
          <span>{state.error}</span>
        </div>
      )}
      {state.ok && (
        <div className="flex items-start gap-2 rounded-md bg-emerald-50 border border-emerald-200 px-3 py-2 text-sm text-emerald-700">
          <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
          <span>Reunión creada.</span>
        </div>
      )}

      <div className="flex justify-end">
        <Button type="submit" disabled={pending} className="bg-blue-600 hover:bg-blue-700 text-white">
          {pending ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Creando…</> : <><CalendarPlus className="h-4 w-4 mr-2" />Agendar</>}
        </Button>
      </div>
    </form>
  )
}
