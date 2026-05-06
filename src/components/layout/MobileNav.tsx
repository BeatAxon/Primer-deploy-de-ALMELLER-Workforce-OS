"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  CalendarRange,
  LayoutDashboard,
  MessageSquareText,
  SquareCheckBig,
  TimerReset,
  Users,
} from "lucide-react"

import { cn } from "@/lib/utils"
import type { OrgRole } from "@/lib/auth/session"

const items = [
  { href: "/overview", label: "Inicio", icon: LayoutDashboard, roles: ["owner", "admin", "hr_manager", "manager"] },
  { href: "/employees", label: "Equipo", icon: Users, roles: ["owner", "admin", "hr_manager", "manager", "employee"] },
  { href: "/attendance", label: "Asist.", icon: TimerReset, roles: ["owner", "admin", "hr_manager", "manager", "employee"] },
  { href: "/tasks", label: "Tareas", icon: SquareCheckBig, roles: ["owner", "admin", "hr_manager", "manager", "employee"] },
  { href: "/calendar", label: "Agenda", icon: CalendarRange, roles: ["owner", "admin", "hr_manager", "manager", "employee"] },
  { href: "/messages", label: "Chat", icon: MessageSquareText, roles: ["owner", "admin", "hr_manager", "manager", "employee"] },
] satisfies Array<{
  href: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  roles: OrgRole[]
}>

export function MobileNav({ role }: { role: OrgRole | null }) {
  const pathname = usePathname()
  const visibleItems = items.filter((item) => role && item.roles.includes(role))

  if (visibleItems.length === 0) return null

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 shadow-[0_-8px_24px_rgba(7,27,51,0.08)] backdrop-blur lg:hidden">
      <div className="mx-auto grid max-w-md grid-cols-6 gap-1">
        {visibleItems.slice(0, 6).map((item) => {
          const Icon = item.icon
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex min-w-0 flex-col items-center gap-1 rounded-lg px-1.5 py-1.5 text-[11px] font-semibold transition-colors",
                active ? "bg-brand-gold-soft text-brand-navy" : "text-slate-500 hover:bg-slate-50 hover:text-brand-navy"
              )}
            >
              <Icon className="h-4 w-4" />
              <span className="truncate">{item.label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
