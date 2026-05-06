import { Badge } from "@/components/ui/badge"
import type { LeaveStatus, LeaveType } from "@/lib/leave-requests/queries"

export const typeLabel: Record<LeaveType, string> = {
  vacation: "Vacaciones",
  sick: "Médico",
  personal: "Personal",
  remote: "Remoto",
  unpaid: "Sin goce",
  other: "Otro",
}

export const typeClass: Record<LeaveType, string> = {
  vacation: "bg-blue-100 text-blue-800 hover:bg-blue-100",
  sick: "bg-rose-100 text-rose-800 hover:bg-rose-100",
  personal: "bg-violet-100 text-violet-800 hover:bg-violet-100",
  remote: "bg-sky-100 text-sky-800 hover:bg-sky-100",
  unpaid: "bg-slate-100 text-slate-700 hover:bg-slate-100",
  other: "bg-slate-100 text-slate-700 hover:bg-slate-100",
}

export const statusLabel: Record<LeaveStatus, string> = {
  pending: "Pendiente",
  approved: "Aprobada",
  rejected: "Rechazada",
  cancelled: "Cancelada",
}

export const statusClass: Record<LeaveStatus, string> = {
  pending: "bg-amber-100 text-amber-800 hover:bg-amber-100",
  approved: "bg-emerald-100 text-emerald-800 hover:bg-emerald-100",
  rejected: "bg-red-100 text-red-800 hover:bg-red-100",
  cancelled: "bg-slate-100 text-slate-700 hover:bg-slate-100",
}

export function TypeBadge({ type }: { type: LeaveType }) {
  return <Badge className={typeClass[type]}>{typeLabel[type]}</Badge>
}

export function StatusBadge({ status }: { status: LeaveStatus }) {
  return <Badge className={statusClass[status]}>{statusLabel[status]}</Badge>
}

export function formatDateRange(start: string, end: string): string {
  const s = new Date(start + "T00:00:00")
  const e = new Date(end + "T00:00:00")
  const fmt = (d: Date) =>
    d.toLocaleDateString("es-CL", { day: "2-digit", month: "short", year: "numeric" })
  if (start === end) return fmt(s)
  return `${fmt(s)} → ${fmt(e)}`
}

export function daysBetween(start: string, end: string): number {
  const s = new Date(start + "T00:00:00").getTime()
  const e = new Date(end + "T00:00:00").getTime()
  return Math.max(1, Math.round((e - s) / 86400000) + 1)
}
