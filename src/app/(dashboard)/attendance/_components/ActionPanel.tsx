"use client"

import { useState, useTransition } from "react"
import {
  LogIn,
  LogOut,
  Coffee,
  Play,
  AlertCircle,
  Loader2,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  clockIn,
  startBreak,
  endBreak,
  clockOut,
  type ActionResult,
} from "../actions"
import type { TodayState } from "@/lib/attendance/queries"

export function ActionPanel({ state }: { state: TodayState }) {
  const [error, setError] = useState<string | null>(null)
  const [pending, startT] = useTransition()
  const [busy, setBusy] = useState<null | "in" | "break-start" | "break-end" | "out">(null)

  function run(id: typeof busy, fn: () => Promise<ActionResult>) {
    setBusy(id)
    setError(null)
    startT(async () => {
      const r = await fn()
      if (!r.ok) setError(r.error)
      setBusy(null)
    })
  }

  const clockedOut = state === "clocked_out"
  const canClockIn = state === "none"
  const canStartBreak = state === "clocked_in"
  const canEndBreak = state === "on_break"
  const canClockOut = state === "clocked_in" || state === "on_break"

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <Button
          onClick={() => run("in", clockIn)}
          disabled={!canClockIn || pending}
          className="h-11 bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-40"
        >
          {busy === "in" ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
          Marcar entrada
        </Button>

        {canEndBreak ? (
          <Button
            onClick={() => run("break-end", endBreak)}
            disabled={pending}
            className="h-11 bg-blue-600 hover:bg-blue-700 text-white"
          >
            {busy === "break-end" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            Terminar pausa
          </Button>
        ) : (
          <Button
            onClick={() => run("break-start", startBreak)}
            disabled={!canStartBreak || pending}
            className="h-11 bg-amber-500 hover:bg-amber-600 text-white disabled:opacity-40"
          >
            {busy === "break-start" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Coffee className="h-4 w-4" />}
            Iniciar pausa
          </Button>
        )}

        <Button
          onClick={() => run("out", clockOut)}
          disabled={!canClockOut || pending}
          className="h-11 col-span-2 bg-slate-800 hover:bg-slate-900 text-white disabled:opacity-40"
        >
          {busy === "out" ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
          Marcar salida
        </Button>
      </div>

      {clockedOut && (
        <p className="text-xs text-slate-500 text-center">
          Jornada cerrada. Si necesitas ajustarla, contacta a RR.HH.
        </p>
      )}

      {error && (
        <div className="flex items-start gap-2 rounded-md bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  )
}
