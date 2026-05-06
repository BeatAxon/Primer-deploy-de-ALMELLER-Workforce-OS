"use client"

import { useActionState, useEffect, useRef } from "react"
import { AlertCircle, CheckCircle2, Loader2, Send } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { createRequest, type ActionState } from "../actions"

const initial: ActionState = { ok: false, error: null }

function todayISO() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

export function CreateRequestForm() {
  const [state, formAction, pending] = useActionState(createRequest, initial)
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    if (state.ok) formRef.current?.reset()
  }, [state.ok])

  const today = todayISO()
  const selectClass =
    "h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-700 " +
    "focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"

  return (
    <form ref={formRef} action={formAction} className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="type" className="text-slate-700">Tipo</Label>
          <select id="type" name="type" defaultValue="vacation" className={selectClass} disabled={pending}>
            <option value="vacation">Vacaciones</option>
            <option value="sick">Médico</option>
            <option value="personal">Personal</option>
            <option value="remote">Trabajo remoto</option>
            <option value="unpaid">Sin goce</option>
            <option value="other">Otro</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-slate-700">Rango</Label>
          <div className="flex gap-2">
            <Input type="date" name="start_date" defaultValue={today} required disabled={pending} />
            <Input type="date" name="end_date" defaultValue={today} required disabled={pending} />
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="reason" className="text-slate-700">Motivo</Label>
        <textarea
          id="reason"
          name="reason"
          required
          minLength={5}
          disabled={pending}
          placeholder="Describe brevemente el motivo de la solicitud…"
          className="min-h-24 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
        />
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
          <span>Solicitud enviada. Queda pendiente de aprobación.</span>
        </div>
      )}

      <div className="flex justify-end">
        <Button type="submit" disabled={pending} className="bg-blue-600 hover:bg-blue-700 text-white">
          {pending ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Enviando…
            </>
          ) : (
            <>
              <Send className="h-4 w-4 mr-2" />
              Enviar solicitud
            </>
          )}
        </Button>
      </div>
    </form>
  )
}
