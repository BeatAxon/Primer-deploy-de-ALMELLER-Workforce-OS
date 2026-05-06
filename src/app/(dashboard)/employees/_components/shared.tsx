import { Badge } from "@/components/ui/badge"

export const roleLabel: Record<string, string> = {
  owner: "Owner",
  admin: "Admin",
  hr_manager: "RR.HH.",
  manager: "Manager",
  employee: "Empleado",
}

export const roleBadgeClass: Record<string, string> = {
  owner: "bg-amber-100 text-amber-800 hover:bg-amber-100",
  admin: "bg-blue-100 text-blue-800 hover:bg-blue-100",
  hr_manager: "bg-violet-100 text-violet-800 hover:bg-violet-100",
  manager: "bg-emerald-100 text-emerald-800 hover:bg-emerald-100",
  employee: "bg-slate-100 text-slate-700 hover:bg-slate-100",
}

export const statusLabel: Record<string, string> = {
  active: "Activo",
  on_leave: "De permiso",
  suspended: "Suspendido",
  terminated: "Desvinculado",
}

export const statusDot: Record<string, string> = {
  active: "bg-emerald-500",
  on_leave: "bg-amber-500",
  suspended: "bg-orange-500",
  terminated: "bg-slate-400",
}

export function initials(first?: string | null, last?: string | null, email = ""): string {
  const a = (first ?? "").trim()
  const b = (last ?? "").trim()
  if (a || b) return `${a.charAt(0)}${b.charAt(0)}`.toUpperCase() || "?"
  return (email.charAt(0) || "?").toUpperCase()
}

export function formatDate(iso: string | null): string {
  if (!iso) return "—"
  return new Date(iso).toLocaleDateString("es-CL", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })
}

export function RoleBadge({ role }: { role: string }) {
  return (
    <Badge className={roleBadgeClass[role] ?? ""}>
      {roleLabel[role] ?? role}
    </Badge>
  )
}

export function StatusDot({ status }: { status: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm text-slate-700">
      <span className={"h-1.5 w-1.5 rounded-full " + (statusDot[status] ?? "bg-slate-400")} />
      {statusLabel[status] ?? status}
    </span>
  )
}
