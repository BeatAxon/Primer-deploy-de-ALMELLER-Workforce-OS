"use client"

import { useState, useTransition } from "react"
import { CheckCircle2, XCircle, Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { approveRequest, rejectRequest } from "../actions"

export function DecisionForm({ id }: { id: string }) {
  const [note, setNote] = useState("")
  const [pending, startT] = useTransition()
  const [err, setErr] = useState<string | null>(null)

  function run(fn: typeof approveRequest) {
    setErr(null)
    const fd = new FormData()
    fd.append("id", id)
    fd.append("decision_note", note)
    startT(async () => {
      const r = await fn(fd)
      if (!r.ok) setErr(r.error)
      else setNote("")
    })
  }

  return (
    <div className="space-y-2">
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Comentario de decisión (opcional)"
        disabled={pending}
        className="w-full min-h-16 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          onClick={() => run(approveRequest)}
          disabled={pending}
          className="bg-emerald-600 hover:bg-emerald-700 text-white"
        >
          {pending ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <CheckCircle2 className="h-4 w-4 mr-1" />}
          Aprobar
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => run(rejectRequest)}
          disabled={pending}
          className="text-red-700 border-red-200 hover:bg-red-50"
        >
          <XCircle className="h-4 w-4 mr-1" />
          Rechazar
        </Button>
        {err && <span className="text-xs text-red-600">{err}</span>}
      </div>
    </div>
  )
}
