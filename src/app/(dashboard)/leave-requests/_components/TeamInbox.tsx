import { CheckCircle2, Inbox } from "lucide-react"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import type { LeaveWithProfile } from "@/lib/leave-requests/queries"
import { DecisionForm } from "./DecisionForm"
import {
  StatusBadge,
  TypeBadge,
  daysBetween,
  formatDateRange,
} from "./shared"

function initials(first: string | null, last: string | null, email: string) {
  const a = (first ?? "").trim()
  const b = (last ?? "").trim()
  if (a || b) return `${a.charAt(0)}${b.charAt(0)}`.toUpperCase() || "?"
  return (email.charAt(0) || "?").toUpperCase()
}

export function TeamInbox({ rows }: { rows: LeaveWithProfile[] }) {
  if (rows.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
        <div className="h-14 w-14 rounded-2xl bg-emerald-50 flex items-center justify-center ring-1 ring-emerald-100">
          <CheckCircle2 className="h-7 w-7 text-emerald-600" />
        </div>
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-slate-900">Bandeja al día</h3>
          <p className="text-xs text-slate-500 max-w-sm">
            No hay solicitudes que coincidan con los filtros actuales.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {rows.map((r) => {
        const email = r.profile?.email ?? "—"
        const name =
          `${r.profile?.first_name ?? ""} ${r.profile?.last_name ?? ""}`.trim() || email
        const approverName = r.approver
          ? `${r.approver.first_name ?? ""} ${r.approver.last_name ?? ""}`.trim()
          : ""

        return (
          <div key={r.id} className="rounded-lg border border-slate-200 bg-white px-4 py-4">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
              <div className="space-y-3 flex-1 min-w-0">
                <div className="flex items-center gap-3">
                  <Avatar className="h-9 w-9 border border-slate-200">
                    <AvatarFallback className="bg-blue-50 text-blue-700 text-xs font-medium">
                      {initials(r.profile?.first_name ?? null, r.profile?.last_name ?? null, email)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{name}</p>
                    <p className="text-xs text-slate-500 truncate">{email}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <TypeBadge type={r.type} />
                  <StatusBadge status={r.status} />
                  <span className="text-xs text-slate-500">
                    {formatDateRange(r.start_date, r.end_date)} · {daysBetween(r.start_date, r.end_date)} día(s)
                  </span>
                </div>

                {r.reason && <p className="text-sm text-slate-700">{r.reason}</p>}

                {r.decision_note && (
                  <div className="rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-600 border border-slate-100">
                    <span className="font-medium">Nota:</span> {r.decision_note}
                    {approverName && <span className="text-slate-400"> — {approverName}</span>}
                  </div>
                )}
              </div>

              {r.status === "pending" && (
                <div className="w-full xl:w-80 shrink-0">
                  <DecisionForm id={r.id} />
                </div>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function InboxEmpty() {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
      <div className="h-14 w-14 rounded-2xl bg-slate-50 flex items-center justify-center ring-1 ring-slate-100">
        <Inbox className="h-7 w-7 text-slate-400" />
      </div>
      <p className="text-sm text-slate-500">Aún no hay solicitudes en la organización.</p>
    </div>
  )
}
