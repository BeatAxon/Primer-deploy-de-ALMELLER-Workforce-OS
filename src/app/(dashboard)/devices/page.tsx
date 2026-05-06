import { Activity, Clock3, Laptop, ShieldCheck, Wifi } from "lucide-react"
import Link from "next/link"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { getDevicesData, type DeviceRow } from "@/lib/devices/queries"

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

export default async function DevicesPage() {
  const data = await getDevicesData()
  const scopeLabel =
    data.scope === "organization" ? "Organización" : data.scope === "team" ? "Equipo directo" : "Mis dispositivos"

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-navy">Device operations</span>
              <Badge className="bg-brand-gold-soft text-brand-navy hover:bg-brand-gold-soft">No invasivo</Badge>
              <Badge className="bg-slate-100 text-slate-700 hover:bg-slate-100">{scopeLabel}</Badge>
            </div>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950">Dispositivos y presencia operativa</h2>
            <p className="mt-1 max-w-3xl text-sm text-slate-500">
              Inventario de dispositivos asignados, heartbeats y actividad agregada. Sin capturas, teclas, URLs ni lectura de contenido privado.
            </p>
          </div>
          <Link href="/activity">
            <Button variant="outline">Ver activity timeline</Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
        <KPI icon={<Laptop className="h-4 w-4" />} label="Dispositivos" value={data.totals.devices} />
        <KPI icon={<Wifi className="h-4 w-4" />} label="Online" value={data.totals.online} />
        <KPI icon={<Activity className="h-4 w-4" />} label="Activos" value={data.totals.active} />
        <KPI icon={<Clock3 className="h-4 w-4" />} label="Idle" value={data.totals.idle} />
        <KPI icon={<Clock3 className="h-4 w-4" />} label="Tiempo activo" value={formatSeconds(data.totals.activeSeconds)} />
        <KPI icon={<ShieldCheck className="h-4 w-4" />} label="Focus" value={formatSeconds(data.totals.focusSeconds)} />
      </div>

      <Card className="border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg text-slate-900">Dispositivos por empleado</CardTitle>
          <CardDescription>
            Estado actual, última conexión y métricas agregadas recibidas hoy por heartbeat.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {data.rows.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-12 text-center text-sm text-slate-500">
              No hay dispositivos registrados todavía. Usa `POST /api/devices/register` o el collector para registrar el primer equipo.
            </div>
          ) : (
            <div className="grid gap-4 xl:grid-cols-2">
              {data.rows.map((device) => (
                <DeviceCard key={device.assignmentId} device={device} />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg text-slate-900">Contrato ético para desktop agent</CardTitle>
          <CardDescription>La arquitectura queda lista para una app companion sin vigilancia invasiva.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-3">
          <PolicyItem title="Permitido" text="Heartbeats, presencia, tiempos agregados y categorías amplias de herramienta." />
          <PolicyItem title="Prohibido" text="Keylogging, screenshots, URLs, títulos de ventana, grabación y contenido privado." />
          <PolicyItem title="Transparencia" text="Consentimiento explícito por usuario y trazabilidad auditable por tenant." />
        </CardContent>
      </Card>
    </div>
  )
}

function DeviceCard({ device }: { device: DeviceRow }) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-950">{device.displayName}</p>
          <p className="mt-1 truncate text-xs text-slate-500">{device.employeeName} · {device.email}</p>
        </div>
        <Badge className={statusClass[device.status]}>{statusLabel[device.status]}</Badge>
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-4">
        <Mini label="Plataforma" value={device.platform} />
        <Mini label="Activo" value={formatSeconds(device.activeSeconds)} />
        <Mini label="Idle" value={formatSeconds(device.idleSeconds)} />
        <Mini label="Focus" value={formatSeconds(device.focusSeconds)} />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <span>{device.heartbeatCount} heartbeats hoy</span>
        <span>·</span>
        <span>{device.lastSeenAt ? `última conexión ${formatWhen(device.lastSeenAt)}` : "sin conexión reciente"}</span>
        <span>·</span>
        <span>{device.topCategory ? categoryLabel[device.topCategory] ?? device.topCategory : "sin categoría"}</span>
        {device.agentVersion && (
          <>
            <span>·</span>
            <span>agent {device.agentVersion}</span>
          </>
        )}
      </div>
    </article>
  )
}

function KPI({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <Card className="border-slate-200 shadow-sm">
      <CardContent className="py-4">
        <div className="flex items-center justify-between">
          <span className="text-xs uppercase tracking-wide text-slate-500">{label}</span>
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-brand-gold-soft text-brand-navy">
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

function PolicyItem({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
      <p className="text-sm font-semibold text-slate-950">{title}</p>
      <p className="mt-1 text-sm text-slate-500">{text}</p>
    </div>
  )
}

function formatSeconds(seconds: number) {
  if (seconds <= 0) return "0m"
  const minutes = Math.round(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`
}

function formatWhen(iso: string) {
  return new Date(iso).toLocaleString("es-EC", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  })
}

