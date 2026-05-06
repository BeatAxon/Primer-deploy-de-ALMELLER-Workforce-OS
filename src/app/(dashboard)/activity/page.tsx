import { Activity, Brain, Clock3, Laptop, ShieldCheck, Users } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { getActivityData, type ActivityData } from "@/lib/activity/queries"
import { grantActivityConsent, revokeActivityConsent } from "./actions"

export const dynamic = "force-dynamic"

const statusLabel = {
  active: "Activo",
  idle: "Idle",
  on_break: "En pausa",
  offline: "Offline",
} as const

const statusClass = {
  active: "bg-emerald-100 text-emerald-800 hover:bg-emerald-100",
  idle: "bg-amber-100 text-amber-800 hover:bg-amber-100",
  on_break: "bg-blue-100 text-blue-800 hover:bg-blue-100",
  offline: "bg-slate-100 text-slate-700 hover:bg-slate-100",
} as const

const categoryLabel: Record<string, string> = {
  coding: "Coding",
  docs: "Docs",
  meeting: "Meeting",
  email: "Email",
  crm: "CRM",
  design: "Design",
  support: "Soporte",
  finance: "Finanzas",
  generic: "General",
  offline: "Offline",
}

export default async function ActivityPage() {
  const data = await getActivityData()
  const scopeLabel =
    data.scope === "organization" ? "Organización" : data.scope === "team" ? "Equipo directo" : "Mi actividad"

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                Workforce analytics
              </span>
              <Badge className="bg-[color:var(--brand-gold-soft)] text-[color:var(--brand-navy)] hover:bg-[color:var(--brand-gold-soft)]">
                No invasivo
              </Badge>
              <Badge className="bg-slate-100 text-slate-700 hover:bg-slate-100">{scopeLabel}</Badge>
            </div>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
              Presencia y actividad de trabajo
            </h2>
            <p className="mt-1 max-w-3xl text-sm text-slate-500">
              Estado explícito, tiempo agregado y categorías amplias de herramienta. Sin keylogging,
              capturas, URLs, títulos de ventana, contenido privado ni monitoreo oculto.
            </p>
          </div>
          <div className="space-y-3">
            <ConsentPanel consent={data.consent} />
            <div className="flex justify-end">
              <Link href="/devices">
                <Button variant="outline" size="sm">
                  <Laptop className="h-4 w-4" />
                  Ver dispositivos
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
        <KPI icon={<Users className="h-4 w-4" />} label="Personas con señal" value={data.totals.peopleWithSignal} />
        <KPI icon={<Activity className="h-4 w-4" />} label="Activos ahora" value={data.totals.activeNow} />
        <KPI icon={<Clock3 className="h-4 w-4" />} label="Tiempo activo" value={formatMinutes(data.totals.activeMinutes)} />
        <KPI icon={<Clock3 className="h-4 w-4" />} label="Tiempo idle" value={formatMinutes(data.totals.idleMinutes)} />
        <KPI icon={<Brain className="h-4 w-4" />} label="Focus time" value={formatMinutes(data.totals.focusMinutes)} />
        <KPI icon={<Laptop className="h-4 w-4" />} label="Colaboración" value={formatMinutes(data.totals.collaborationMinutes)} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg text-slate-900">Estado actual</CardTitle>
            <CardDescription>
              Último heartbeat por persona visible. Cada snapshot representa una ventana agregada de trabajo.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {data.rows.length === 0 ? (
              <Empty text="No hay señales reales de actividad hoy. Cuando un cliente autorizado envíe heartbeats, aparecerán aquí." />
            ) : (
              <div className="grid gap-3 xl:grid-cols-2">
                {data.rows.map((row) => (
                  <article key={row.profileId} className="rounded-lg border border-slate-200 bg-white px-4 py-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold text-slate-900">{row.name}</h3>
                        <p className="truncate text-xs text-slate-500">{row.email}</p>
                      </div>
                      <Badge className={statusClass[row.latestStatus]}>{statusLabel[row.latestStatus]}</Badge>
                    </div>
                    <div className="mt-4 grid gap-3 md:grid-cols-3">
                      <Mini label="Activo" value={formatMinutes(row.activeMinutes)} />
                      <Mini label="Idle" value={formatMinutes(row.idleMinutes)} />
                      <Mini label="Focus" value={row.avgFocus == null ? "—" : `${row.avgFocus}%`} />
                    </div>
                    <p className="mt-3 text-xs text-slate-500">
                      {row.snapshots} snapshots · {row.topCategory ? categoryLabel[row.topCategory] ?? row.topCategory : "Sin categoría"} · última señal {formatWhen(row.latestAt)}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg text-slate-900">Categorías agregadas</CardTitle>
            <CardDescription>Herramientas por tipo, nunca por contenido ni URL.</CardDescription>
          </CardHeader>
          <CardContent>
            {Object.keys(data.totals.byCategory).length === 0 ? (
              <Empty text="Sin categorías registradas hoy." />
            ) : (
              <div className="space-y-3">
                {Object.entries(data.totals.byCategory)
                  .sort((a, b) => b[1] - a[1])
                  .map(([category, count]) => (
                    <CategoryBar
                      key={category}
                      label={categoryLabel[category] ?? category}
                      count={count}
                      total={data.totals.snapshots}
                    />
                  ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg text-slate-900">Marco ético del collector</CardTitle>
            <CardDescription>Contrato técnico para una futura app de escritorio o companion.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-slate-600">
            <EthicItem label="Se acepta" text="status, focusScore, toolCategory, windowMinutes, sourceClient y versión del agente." />
            <EthicItem label="Se rechaza" text="teclas, screenshots, URLs, títulos de ventana, nombres de archivos privados o contenido leído." />
            <EthicItem label="Consentimiento" text="El endpoint no guarda snapshots si el usuario no otorgó consentimiento explícito." />
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-600">
              POST /api/activity/collector
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg text-slate-900">Timeline resumido</CardTitle>
            <CardDescription>Últimas señales agregadas recibidas hoy.</CardDescription>
          </CardHeader>
          <CardContent>
            {data.timeline.length === 0 ? (
              <Empty text="Sin timeline para hoy." />
            ) : (
              <div className="space-y-3">
                {data.timeline.map((item) => (
                  <div key={item.id} className="grid gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 md:grid-cols-[1fr_auto] md:items-center">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold text-slate-900">{item.name}</p>
                        <Badge className={statusClass[item.status]}>{statusLabel[item.status]}</Badge>
                        {item.category && (
                          <Badge className="bg-slate-100 text-slate-700 hover:bg-slate-100">
                            {categoryLabel[item.category] ?? item.category}
                          </Badge>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {item.sourceClient} · {formatWhen(item.capturedAt)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function ConsentPanel({ consent }: { consent: ActivityData["consent"] }) {
  return (
    <div className="max-w-md rounded-lg border border-slate-200 bg-slate-50 p-3">
      <div className="flex items-start gap-2">
        <ShieldCheck className="mt-0.5 h-4 w-4 text-emerald-600" />
        <div>
          <p className="text-sm font-semibold text-slate-900">
            {consent.consented ? "Consentimiento activo" : "Consentimiento pendiente"}
          </p>
          <p className="mt-1 text-xs leading-5 text-slate-500">{consent.disclosure}</p>
        </div>
      </div>
      <form action={consent.consented ? revokeActivityConsent : grantActivityConsent} className="mt-3 flex justify-end">
        <Button type="submit" variant={consent.consented ? "outline" : "default"} size="sm">
          {consent.consented ? "Revocar" : "Aceptar transparencia"}
        </Button>
      </form>
    </div>
  )
}

function KPI({ icon, label, value }: { icon: ReactNode; label: string; value: string | number }) {
  return (
    <Card className="border-slate-200 shadow-sm">
      <CardContent className="py-4">
        <div className="flex items-center justify-between">
          <span className="text-xs uppercase tracking-wide text-slate-500">{label}</span>
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-blue-100 text-blue-700">
            {icon}
          </span>
        </div>
        <div className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">{value}</div>
      </CardContent>
    </Card>
  )
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-slate-50 px-3 py-2">
      <div className="text-[11px] uppercase tracking-wide text-slate-500">{label}</div>
      <div className="mt-1 truncate text-sm font-medium text-slate-900">{value}</div>
    </div>
  )
}

function CategoryBar({ label, count, total }: { label: string; count: number; total: number }) {
  const pct = total === 0 ? 0 : Math.round((count / total) * 100)
  return (
    <div>
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium text-slate-800">{label}</span>
        <span className="text-xs text-slate-500">{count} snapshots</span>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full bg-[color:var(--brand-gold)]" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

function EthicItem({ label, text }: { label: string; text: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-sm text-slate-700">{text}</p>
    </div>
  )
}

function Empty({ text }: { text: string }) {
  return (
    <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 py-10 text-center text-sm text-slate-500">
      {text}
    </div>
  )
}

function formatWhen(iso: string) {
  return new Date(iso).toLocaleString("es-EC", {
    hour: "2-digit",
    minute: "2-digit",
  })
}

function formatMinutes(minutes: number) {
  if (minutes <= 0) return "0m"
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`
}
