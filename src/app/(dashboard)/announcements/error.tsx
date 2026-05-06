"use client"

import { useEffect } from "react"
import { AlertCircle } from "lucide-react"

import { Button } from "@/components/ui/button"

export default function AnnouncementsError({
  error,
  reset,
}: {
  error: Error
  reset: () => void
}) {
  useEffect(() => {
    console.error("[announcements] render error:", error)
  }, [error])

  return (
    <div className="rounded-lg border border-red-200 bg-red-50 px-6 py-8 text-red-800">
      <div className="flex items-center gap-2 font-semibold">
        <AlertCircle className="h-5 w-5" />
        No se pudieron cargar los comunicados
      </div>
      <p className="mt-2 text-sm">{error.message}</p>
      <Button type="button" variant="outline" className="mt-4 bg-white" onClick={reset}>
        Reintentar
      </Button>
    </div>
  )
}
