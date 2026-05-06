"use client"

import { useActionState, useEffect, useRef, useState } from "react"
import { AlertCircle, CheckCircle2, Loader2, Megaphone } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { createAnnouncement, type ActionState } from "../actions"

const initial: ActionState = { ok: false, error: null }

const selectClass =
  "h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-700 " +
  "focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"

export function CreateAnnouncementForm({
  departments,
}: {
  departments: { id: string; name: string }[]
}) {
  const [state, formAction, pending] = useActionState(createAnnouncement, initial)
  const [audience, setAudience] = useState<"all" | "department" | "managers">("all")
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset()
      setAudience("all")
    }
  }, [state.ok])

  return (
    <form ref={formRef} action={formAction} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="title" className="text-slate-700">Título</Label>
        <Input id="title" name="title" required minLength={3} maxLength={200} placeholder="Ej. Cierre operativo de fin de mes" disabled={pending} />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="body" className="text-slate-700">Contenido</Label>
        <textarea
          id="body"
          name="body"
          required
          minLength={10}
          disabled={pending}
          placeholder="Escribe el mensaje principal. Markdown no soportado aún."
          className="min-h-28 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="audience" className="text-slate-700">Audiencia</Label>
          <select
            id="audience"
            name="audience"
            value={audience}
            onChange={(e) => setAudience(e.target.value as typeof audience)}
            disabled={pending}
            className={selectClass}
          >
            <option value="all">Toda la organización</option>
            <option value="managers">Solo líderes</option>
            <option value="department">Departamento…</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="priority" className="text-slate-700">Prioridad</Label>
          <select id="priority" name="priority" defaultValue="normal" disabled={pending} className={selectClass}>
            <option value="normal">Normal</option>
            <option value="high">Alta</option>
            <option value="urgent">Urgente</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="department_id" className="text-slate-700">Departamento</Label>
          <select
            id="department_id"
            name="department_id"
            disabled={pending || audience !== "department"}
            className={selectClass + (audience !== "department" ? " opacity-50" : "")}
            defaultValue=""
          >
            <option value="">{audience === "department" ? "Selecciona…" : "—"}</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
        </div>
      </div>

      <label className="inline-flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" name="pinned" disabled={pending} className="rounded border-slate-300" />
        Fijar en la parte superior del feed
      </label>

      {state.error && (
        <div className="flex items-start gap-2 rounded-md bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
          <span>{state.error}</span>
        </div>
      )}
      {state.ok && (
        <div className="flex items-start gap-2 rounded-md bg-emerald-50 border border-emerald-200 px-3 py-2 text-sm text-emerald-700">
          <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
          <span>Comunicado publicado en el feed.</span>
        </div>
      )}

      <div className="flex justify-end">
        <Button type="submit" disabled={pending} className="bg-blue-600 hover:bg-blue-700 text-white">
          {pending ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Publicando…</> : <><Megaphone className="h-4 w-4 mr-2" />Publicar</>}
        </Button>
      </div>
    </form>
  )
}
