"use client"

import { Button } from "@/components/ui/button"

export default function CalendarError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-3xl rounded-lg border border-red-200 bg-red-50 p-6">
      <h2 className="text-lg font-semibold text-red-900">No se pudo cargar calendario</h2>
      <p className="mt-2 text-sm text-red-700">{error.message}</p>
      <Button type="button" className="mt-4" onClick={reset}>
        Reintentar
      </Button>
    </div>
  )
}
