export function formatTime(iso: string | null): string {
  if (!iso) return "—"
  return new Date(iso).toLocaleTimeString("es-CL", {
    hour: "2-digit",
    minute: "2-digit",
  })
}

export function formatDay(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number)
  return new Date(y, m - 1, d).toLocaleDateString("es-CL", {
    weekday: "short",
    day: "2-digit",
    month: "short",
  })
}

export function formatMinutes(total: number): string {
  if (total <= 0) return "0h 0m"
  const h = Math.floor(total / 60)
  const m = total % 60
  return `${h}h ${m}m`
}

export const statusLabel: Record<string, string> = {
  present: "Presente",
  late: "Atrasado",
  absent: "Ausente",
  on_leave: "De permiso",
  remote: "Remoto",
}

export const statusClass: Record<string, string> = {
  present: "bg-emerald-100 text-emerald-800",
  late: "bg-amber-100 text-amber-800",
  absent: "bg-red-100 text-red-800",
  on_leave: "bg-violet-100 text-violet-800",
  remote: "bg-blue-100 text-blue-800",
}
