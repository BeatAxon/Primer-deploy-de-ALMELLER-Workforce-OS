import { Inbox } from "lucide-react"

import { Button } from "@/components/ui/button"
import type { LeaveWithProfile } from "@/lib/leave-requests/queries"
import { cancelRequestFormAction } from "../actions"
import {
  StatusBadge,
  TypeBadge,
  daysBetween,
  formatDateRange,
} from "./shared"

export function MyRequestsList({ rows }: { rows: LeaveWithProfile[] }) {
  if (rows.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
        <div className="h-14 w-14 rounded-2xl bg-blue-50 flex items-center justify-center ring-1 ring-blue-100">
          <Inbox className="h-7 w-7 text-blue-600" />
        </div>
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-slate-900">Aún no tienes solicitudes</h3>
          <p className="text-xs text-slate-500 max-w-sm">
            Crea tu primer requerimiento con el formulario de la izquierda.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {rows.map((r) => (
        <div key={r.id} className="rounded-lg border border-slate-200 bg-white px-4 py-3">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <TypeBadge type={r.type} />
            <StatusBadge status={r.status} />
            <span className="text-xs text-slate-500">
              {formatDateRange(r.start_date, r.end_date)} · {daysBetween(r.start_date, r.end_date)} día(s)
            </span>
          </div>
          {r.reason && <p className="text-sm text-slate-700">{r.reason}</p>}
          {r.decision_note && (
            <div className="mt-2 rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-600 border border-slate-100">
              <span className="font-medium">Comentario del aprobador:</span> {r.decision_note}
              {r.approver && (
                <span className="text-slate-400">
                  {" — "}
                  {`${r.approver.first_name ?? ""} ${r.approver.last_name ?? ""}`.trim() || "—"}
                </span>
              )}
            </div>
          )}
          {r.status === "pending" && (
            <div className="mt-3 flex justify-end">
              <form action={cancelRequestFormAction}>
                <input type="hidden" name="id" value={r.id} />
                <Button type="submit" variant="ghost" size="sm" className="text-red-600 hover:text-red-700">
                  Cancelar solicitud
                </Button>
              </form>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
