import { CalendarDays, MapPin, Video } from "lucide-react"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { requireMembership } from "@/lib/auth/session"
import {
  listInviteesPool,
  listMeetings,
  type Meeting,
} from "@/lib/meetings/queries"
import { CreateMeetingForm } from "./_components/CreateMeetingForm"

export const dynamic = "force-dynamic"

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("es-CL", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export default async function MeetingsPage() {
  const session = await requireMembership()
  const [upcoming, past, invitees] = await Promise.all([
    listMeetings("upcoming"),
    listMeetings("past"),
    listInviteesPool(),
  ])

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Reuniones</h2>
        <p className="text-slate-500">
          Agenda real de la organización con participantes, ubicación y enlaces externos.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg text-slate-900">Crear reunión</CardTitle>
            <CardDescription>
              Crea un evento interno y agrega participantes del tenant activo.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CreateMeetingForm invitees={invitees} currentUserId={session.userId} />
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg text-slate-900">Próximas reuniones</CardTitle>
            <CardDescription>
              {upcoming.length === 0 ? "No hay reuniones próximas." : `${upcoming.length} eventos próximos.`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {upcoming.length === 0 ? (
              <Empty text="Agenda vacía. Crea la primera reunión desde el formulario." />
            ) : (
              <MeetingList meetings={upcoming} />
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg text-slate-900">Historial reciente</CardTitle>
          <CardDescription>Últimas reuniones ya finalizadas.</CardDescription>
        </CardHeader>
        <CardContent>
          {past.length === 0 ? <Empty text="Todavía no hay reuniones pasadas." /> : <MeetingList meetings={past.slice(0, 8)} />}
        </CardContent>
      </Card>
    </div>
  )
}

function MeetingList({ meetings }: { meetings: Meeting[] }) {
  return (
    <div className="space-y-3">
      {meetings.map((meeting) => {
        const organizer =
          `${meeting.organizer?.first_name ?? ""} ${meeting.organizer?.last_name ?? ""}`.trim() ||
          meeting.organizer?.email ||
          "Equipo"
        return (
          <article key={meeting.id} className="rounded-lg border border-slate-200 bg-white px-4 py-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
              <div className="min-w-0">
                <h3 className="text-base font-semibold text-slate-900">{meeting.title}</h3>
                <p className="mt-1 text-xs text-slate-500">
                  {formatDateTime(meeting.starts_at)} - {formatDateTime(meeting.ends_at)} · Organiza {organizer}
                </p>
                {meeting.description && (
                  <p className="mt-2 text-sm text-slate-600 whitespace-pre-wrap">{meeting.description}</p>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  {meeting.location && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {meeting.location}
                    </span>
                  )}
                  {meeting.external_event_url && (
                    <a
                      href={meeting.external_event_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-blue-700 hover:text-blue-800"
                    >
                      <Video className="h-3.5 w-3.5" />
                      Abrir enlace
                    </a>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 md:justify-end">
                <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100">
                  {meeting.provider ?? "internal"}
                </Badge>
                <Badge className="bg-slate-100 text-slate-700 hover:bg-slate-100">
                  {meeting.participants.length} participantes
                </Badge>
              </div>
            </div>
          </article>
        )
      })}
    </div>
  )
}

function Empty({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 py-12 text-center">
      <CalendarDays className="h-8 w-8 text-slate-300" />
      <p className="max-w-md text-sm text-slate-500">{text}</p>
    </div>
  )
}
