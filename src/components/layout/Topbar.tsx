import Link from "next/link"
import { CalendarRange, LogOut, SquareCheckBig, UserPlus } from "lucide-react"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { BrandLogo } from "@/components/brand/BrandLogo"
import type { Session } from "@/lib/auth/session"
import { signOut } from "@/app/login/actions"

const roleLabel: Record<string, string> = {
  owner: "Owner",
  admin: "Admin",
  hr_manager: "RR.HH.",
  manager: "Manager",
  employee: "Empleado",
}

function initials(first: string | null, last: string | null, email: string) {
  const a = (first ?? "").trim()
  const b = (last ?? "").trim()
  if (a || b) return `${a.charAt(0)}${b.charAt(0)}`.toUpperCase() || "?"
  return (email.charAt(0) || "?").toUpperCase()
}

export function Topbar({ session }: { session: Session }) {
  const name = `${session.firstName ?? ""} ${session.lastName ?? ""}`.trim() || session.email
  const canCreateEmployees = session.role === "owner" || session.role === "admin" || session.role === "hr_manager"

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 px-4 py-3 shadow-[0_1px_0_rgba(7,27,51,0.03)] backdrop-blur md:px-6">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <BrandLogo className="w-24 lg:hidden" />
          <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600">
            <CalendarRange className="h-4 w-4" />
            Operación {new Date().toLocaleDateString("es-EC", { day: "2-digit", month: "short" })}
          </div>
          <Link
            href="/tasks?assigned=me"
            className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-sm transition-colors hover:border-brand-gold/50 hover:bg-brand-gold-soft md:inline-flex"
          >
            <SquareCheckBig className="h-4 w-4 text-blue-600" />
            Mis tareas
          </Link>
          <Link
            href="/calendar"
            className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-sm transition-colors hover:border-brand-gold/50 hover:bg-brand-gold-soft md:inline-flex"
          >
            <CalendarRange className="h-4 w-4 text-violet-600" />
            Calendario
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {canCreateEmployees && (
            <Link
              href="/employees/new"
              className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-brand-navy px-3 text-sm font-semibold text-white shadow-sm shadow-brand-navy/10 transition-colors hover:bg-brand-navy-2"
            >
              <UserPlus className="h-4 w-4" />
              Alta colaborador
            </Link>
          )}
          <form action={signOut}>
            <Button
              type="submit"
              variant="ghost"
              size="icon"
              className="rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              aria-label="Cerrar sesión"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </form>
          <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-sm">
            <Avatar className="h-10 w-10 border border-brand-gold/40">
              <AvatarFallback className="bg-brand-gold-soft text-xs font-semibold text-brand-navy">
                {initials(session.firstName, session.lastName, session.email)}
              </AvatarFallback>
            </Avatar>
            <div className="hidden min-w-0 sm:block">
              <div className="truncate text-sm font-semibold text-slate-900">{name}</div>
              <div className="truncate text-xs text-slate-500">
                {session.role ? roleLabel[session.role] : "Sin rol"} · workspace activo
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}
