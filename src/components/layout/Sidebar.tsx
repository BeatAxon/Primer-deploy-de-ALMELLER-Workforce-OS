"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  Activity,
  CalendarDays,
  CalendarRange,
  ClipboardList,
  BadgeDollarSign,
  LayoutDashboard,
  Laptop,
  Megaphone,
  MessageSquareText,
  Settings,
  ShieldCheck,
  SquareCheckBig,
  TimerReset,
  Users,
} from "lucide-react"

import { cn } from "@/lib/utils"
import type { OrgRole } from "@/lib/auth/session"
import { BrandLogo } from "@/components/brand/BrandLogo"

type ModuleKey =
  | "overview"
  | "employees"
  | "attendance"
  | "activity"
  | "devices"
  | "payroll"
  | "requests"
  | "tasks"
  | "messages"
  | "calendar"
  | "meetings"
  | "announcements"
  | "settings"
  | "platform"

const access: Record<OrgRole, ModuleKey[]> = {
  owner: ["overview", "employees", "attendance", "activity", "devices", "payroll", "requests", "tasks", "messages", "calendar", "meetings", "announcements", "settings"],
  admin: ["overview", "employees", "attendance", "activity", "devices", "payroll", "requests", "tasks", "messages", "calendar", "meetings", "announcements", "settings"],
  hr_manager: ["overview", "employees", "attendance", "activity", "devices", "payroll", "requests", "tasks", "messages", "calendar", "meetings", "announcements", "settings"],
  manager: ["overview", "employees", "attendance", "activity", "devices", "payroll", "requests", "tasks", "messages", "calendar", "meetings", "announcements", "settings"],
  employee: ["employees", "attendance", "payroll", "requests", "tasks", "messages", "calendar", "meetings", "settings"],
}

const navItems: Array<{
  label: string
  href: string
  module: ModuleKey
  icon: React.ComponentType<{ className?: string }>
  group: "platform" | "command" | "people" | "operations" | "communication"
}> = [
  { label: "Plataforma", href: "/platform", module: "platform", icon: ShieldCheck, group: "platform" },
  { label: "Command Center", href: "/overview", module: "overview", icon: LayoutDashboard, group: "command" },
  { label: "Directorio", href: "/employees", module: "employees", icon: Users, group: "people" },
  { label: "Asistencia", href: "/attendance", module: "attendance", icon: TimerReset, group: "people" },
  { label: "Actividad", href: "/activity", module: "activity", icon: Activity, group: "people" },
  { label: "Dispositivos", href: "/devices", module: "devices", icon: Laptop, group: "people" },
  { label: "Nómina", href: "/payroll", module: "payroll", icon: BadgeDollarSign, group: "people" },
  { label: "Solicitudes", href: "/leave-requests", module: "requests", icon: ClipboardList, group: "operations" },
  { label: "Tareas", href: "/tasks", module: "tasks", icon: SquareCheckBig, group: "operations" },
  { label: "Calendario", href: "/calendar", module: "calendar", icon: CalendarRange, group: "operations" },
  { label: "Mensajes", href: "/messages", module: "messages", icon: MessageSquareText, group: "communication" },
  { label: "Reuniones", href: "/meetings", module: "meetings", icon: CalendarDays, group: "communication" },
  { label: "Comunicados", href: "/announcements", module: "announcements", icon: Megaphone, group: "communication" },
]

const groupLabels: Record<(typeof navItems)[number]["group"], string> = {
  platform: "Governance",
  command: "Executive",
  people: "Workforce",
  operations: "Operations",
  communication: "Collaboration",
}

export function Sidebar({
  role,
  isPlatformSuperAdmin = false,
}: {
  role: OrgRole | null
  isPlatformSuperAdmin?: boolean
}) {
  const pathname = usePathname()
  const visibleItems = navItems.filter((item) => {
    if (item.module === "platform") return isPlatformSuperAdmin
    return !!role && access[role].includes(item.module)
  })

  return (
    <aside className="hidden h-screen w-[276px] shrink-0 border-r border-white/10 bg-brand-navy px-3 py-4 text-slate-300 lg:flex lg:flex-col">
      <div className="px-2 pb-5">
        <div className="rounded-xl border border-white/10 bg-white px-3 py-3 shadow-lg shadow-black/10">
          <div className="flex items-center gap-3">
            <BrandLogo className="w-28 shrink-0" />
            <div className="min-w-0 border-l border-slate-200 pl-3">
              <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-brand-gold">Enterprise</div>
              <div className="truncate text-sm font-semibold tracking-tight text-brand-navy">Workforce OS</div>
            </div>
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-4 overflow-y-auto px-1">
        {(["platform", "command", "people", "operations", "communication"] as const).map((group) => {
          const items = visibleItems.filter((item) => item.group === group)
          if (items.length === 0) return null
          return (
            <div key={group}>
              <div className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-400/80">
                {groupLabels[group]}
              </div>
              <div className="space-y-1">
                {items.map((item) => {
                  const Icon = item.icon
                  const active = pathname === item.href || pathname.startsWith(`${item.href}/`)
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                        active ? "bg-white/10 text-white ring-1 ring-brand-gold/35" : "text-slate-400 hover:bg-white/5 hover:text-slate-100"
                      )}
                    >
                      {active && <span className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full bg-brand-gold" />}
                      <Icon className={cn("h-5 w-5 shrink-0", active ? "text-brand-gold" : "text-slate-500")} />
                      <span>{item.label}</span>
                    </Link>
                  )
                })}
              </div>
            </div>
          )
        })}
      </nav>

      <div className="space-y-3 px-1 pt-4">
        <Link
          href="/settings"
          className={cn(
            "group relative flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition-colors",
            pathname === "/settings"
              ? "bg-white/10 text-white ring-1 ring-brand-gold/30"
              : "text-slate-400 hover:bg-white/5 hover:text-slate-100"
          )}
        >
          {pathname === "/settings" && <span className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full bg-brand-gold" />}
          <Settings className={cn("h-5 w-5", pathname === "/settings" ? "text-brand-gold" : "text-slate-500")} />
          <span>Configuración</span>
        </Link>
        <div className="rounded-lg border border-white/10 bg-white/5 px-3 py-3">
          <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400/80">Seguridad del tenant</div>
          <div className="mt-1 text-xs font-medium text-slate-200">RLS + sesión verificada</div>
          <div className="mt-2 h-1 rounded-full bg-white/10">
            <div className="h-1 w-4/5 rounded-full bg-brand-gold/90" />
          </div>
        </div>
      </div>
    </aside>
  )
}
