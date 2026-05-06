"use client"

import { useEffect } from "react"
import { AlertTriangle, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

export default function LeaveRequestsError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error("[leave-requests] render error:", error)
  }, [error])

  return (
    <div className="max-w-2xl mx-auto">
      <Card className="border-red-200 shadow-sm">
        <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
          <div className="h-14 w-14 rounded-2xl bg-red-50 flex items-center justify-center ring-1 ring-red-100">
            <AlertTriangle className="h-7 w-7 text-red-600" />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-semibold text-slate-900">
              No pudimos cargar las solicitudes
            </h3>
            <p className="text-sm text-slate-500 max-w-md">
              Hubo un problema al leer tus requerimientos o la bandeja del equipo.
              Intenta de nuevo; si persiste, contacta al administrador.
            </p>
            {error.digest && (
              <p className="text-[11px] text-slate-400 font-mono">ref: {error.digest}</p>
            )}
          </div>
          <Button onClick={reset} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Reintentar
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
