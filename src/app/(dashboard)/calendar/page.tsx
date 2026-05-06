import { CalendarDays, MapPin } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  getCalendarDataset,
  type CalendarFilterType,
  type CalendarItem,
} from "@/lib/calendar/queries"
import { requireMembership } from "@/lib/auth/session"
import { CalendarControls } from "./_components/CalendarControls"
import { CalendarEventForm } from "./_components/CalendarEventForm"

export const dynamic = "force-dynamic"

type SearchParams = Promise<{
  month?: string
  type?: string
}>

const validTypes: CalendarFilterType[] = ["all", "event", "meeting", "task"]

export default async function CalendarPage({ searchParams }: { searchParams: SearchParams }) {
  await requireMembership()
  const sp = await searchParams
  const type = validTypes.includes(sp.type as CalendarFilterType)
    ? (sp.type as CalendarFilterType)
    : "all"
  const dataset = await getCalendarDataset({ month: sp.month, type })
  const upcoming = dataset.items
    .filter((item) => item.dateKey >= new Date().toISOString().slice(0, 10))
    .slice(0, 8)

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Calendario</h2>
          <p className="text-slate-500">
            Vista interna de eventos, reuniones y deadlines de tareas del tenant activo.
          </p>
        </div>
        <CalendarControls />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg text-slate-900">
              {monthLabel(dataset.month.key)}
            </CardTitle>
            <CardDescription>
              {dataset.items.length === 0
                ? "No hay elementos visibles en este período."
                : `${dataset.items.length} elementos en el calendario.`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <div className="min-w-[760px]">
                <div className="grid grid-cols-7 overflow-hidden rounded-t-xl border-l border-t border-slate-200 text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
                  {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((day) => (
                    <div key={day} className="border-b border-r border-slate-200 bg-slate-50 px-2 py-2">
                      {day}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-7 border-l border-slate-200">
                  {dataset.month.days.map((day) => {
                    const items = dataset.itemsByDate[day.date] ?? []
                    return (
                      <div
                        key={day.date}
                        className={
                          day.inMonth
                            ? "min-h-32 border-b border-r border-slate-200 bg-white p-2 transition-colors hover:bg-brand-gold-soft/20"
                            : "min-h-32 border-b border-r border-slate-200 bg-slate-50 p-2 text-slate-400"
                        }
                      >
                        <div className="mb-2 flex items-center justify-between">
                          <span
                            className={
                              day.isToday
                                ? "flex h-6 w-6 items-center justify-center rounded-full bg-slate-950 text-xs font-semibold text-white"
                                : "text-xs font-semibold"
                            }
                          >
                            {day.dayNumber}
                          </span>
                        </div>
                        <div className="space-y-1">
                          {items.slice(0, 4).map((item) => (
                            <CalendarChip key={`${item.type}-${item.id}`} item={item} />
                          ))}
                          {items.length > 4 && (
                            <div className="text-[11px] font-medium text-slate-500">+{items.length - 4} más</div>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          {dataset.canManageEvents && (
            <Card className="border-slate-200 shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg text-slate-900">Crear evento</CardTitle>
                <CardDescription>
                  Evento interno preparado para futura sincronización Google/Microsoft.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <CalendarEventForm />
              </CardContent>
            </Card>
          )}

          <Card className="border-slate-200 shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg text-slate-900">Próximos</CardTitle>
              <CardDescription>Agenda visible desde hoy.</CardDescription>
            </CardHeader>
            <CardContent>
              {upcoming.length === 0 ? (
                <Empty text="No hay próximos elementos con los filtros actuales." />
              ) : (
                <div className="space-y-3">
                  {upcoming.map((item) => (
                    <AgendaItem key={`${item.type}-${item.id}`} item={item} />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {dataset.canManageEvents && dataset.manualEvents.length > 0 && (
            <Card className="border-slate-200 shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg text-slate-900">Editar eventos internos</CardTitle>
                <CardDescription>Edición básica de eventos creados en ALMELLER.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                {dataset.manualEvents.slice(0, 3).map((event) => (
                  <div key={event.id} className="rounded-lg border border-slate-200 p-4">
                    <CalendarEventForm event={event} />
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}

function CalendarChip({ item }: { item: CalendarItem }) {
  return (
    <div className={`truncate rounded-md px-2 py-1 text-[11px] font-medium ${chipClass(item.type)}`}>
      {timeLabel(item)} {item.title}
    </div>
  )
}

function AgendaItem({ item }: { item: CalendarItem }) {
  return (
    <article className="rounded-lg border border-slate-200 bg-white p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Badge className={badgeClass(item.type)}>{item.metadata.label}</Badge>
            <span className="text-xs text-slate-500">{dateTimeLabel(item)}</span>
          </div>
          <h3 className="mt-2 text-sm font-semibold text-slate-900">{item.title}</h3>
          {item.description && <p className="mt-1 line-clamp-2 text-xs text-slate-500">{item.description}</p>}
          {item.metadata.location && (
            <p className="mt-2 inline-flex items-center gap-1 text-xs text-slate-500">
              <MapPin className="h-3.5 w-3.5" />
              {item.metadata.location}
            </p>
          )}
        </div>
        <CalendarDays className="h-4 w-4 shrink-0 text-slate-300" />
      </div>
    </article>
  )
}

function Empty({ text }: { text: string }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center text-sm text-slate-500">
      {text}
    </div>
  )
}

function monthLabel(month: string): string {
  return new Date(`${month}-01T00:00:00`).toLocaleDateString("es-EC", {
    month: "long",
    year: "numeric",
  })
}

function dateTimeLabel(item: CalendarItem): string {
  const date = new Date(item.startsAt)
  const label = date.toLocaleDateString("es-EC", { day: "2-digit", month: "short" })
  if (item.allDay) return label
  return `${label} · ${date.toLocaleTimeString("es-EC", { hour: "2-digit", minute: "2-digit" })}`
}

function timeLabel(item: CalendarItem): string {
  if (item.allDay) return ""
  return new Date(item.startsAt).toLocaleTimeString("es-EC", { hour: "2-digit", minute: "2-digit" })
}

function chipClass(type: CalendarItem["type"]): string {
  return {
    event: "bg-slate-100 text-slate-700",
    meeting: "bg-blue-100 text-blue-800",
    task: "bg-amber-100 text-amber-800",
  }[type]
}

function badgeClass(type: CalendarItem["type"]): string {
  return {
    event: "bg-slate-100 text-slate-700 hover:bg-slate-100",
    meeting: "bg-blue-100 text-blue-800 hover:bg-blue-100",
    task: "bg-amber-100 text-amber-800 hover:bg-amber-100",
  }[type]
}
