import { Megaphone, Pin } from "lucide-react"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"

import { requireMembership } from "@/lib/auth/session"
import { canPublish, listAnnouncements } from "@/lib/announcements/queries"
import { listDepartments } from "@/lib/employees/queries"
import { CreateAnnouncementForm } from "./_components/CreateAnnouncementForm"

export const dynamic = "force-dynamic"

const audienceLabel = {
  all: "Toda la organización",
  managers: "Solo líderes",
  department: "Departamento",
  custom: "Personalizada",
} as const

const priorityLabel = { normal: "Normal", high: "Alta", urgent: "Urgente" } as const
const priorityClass = {
  normal: "bg-slate-100 text-slate-700 hover:bg-slate-100",
  high: "bg-amber-100 text-amber-800 hover:bg-amber-100",
  urgent: "bg-red-100 text-red-800 hover:bg-red-100",
} as const

function initials(first: string | null, last: string | null, email: string) {
  const a = (first ?? "").trim(), b = (last ?? "").trim()
  if (a || b) return `${a.charAt(0)}${b.charAt(0)}`.toUpperCase() || "?"
  return (email.charAt(0) || "?").toUpperCase()
}

function formatWhen(iso: string) {
  return new Date(iso).toLocaleString("es-CL", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  })
}

export default async function AnnouncementsPage() {
  const session = await requireMembership()
  const showPublisher = canPublish(session.role)
  const [feed, departments] = await Promise.all([
    listAnnouncements(),
    showPublisher ? listDepartments() : Promise.resolve([]),
  ])

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Comunicados</h2>
        <p className="text-slate-500">
          Feed oficial de la organización. Publicaciones segmentadas por audiencia y prioridad.
        </p>
      </div>

      {showPublisher && (
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg text-slate-900">Publicar comunicado</CardTitle>
            <CardDescription>
              Visible al instante para la audiencia elegida. RLS filtra por organización.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CreateAnnouncementForm departments={departments} />
          </CardContent>
        </Card>
      )}

      <Card className="border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg text-slate-900">Feed institucional</CardTitle>
          <CardDescription>
            {feed.length === 0 ? "Aún no hay publicaciones visibles." : `${feed.length} publicaciones visibles.`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {feed.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 py-14 text-center">
              <div className="h-14 w-14 rounded-2xl bg-blue-50 flex items-center justify-center ring-1 ring-blue-100">
                <Megaphone className="h-7 w-7 text-blue-600" />
              </div>
              <p className="text-sm text-slate-500 max-w-md">
                {showPublisher
                  ? "Crea tu primer comunicado con el formulario de arriba."
                  : "Cuando tu equipo publique un anuncio, aparecerá aquí."}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {feed.map((a) => {
                const authorName =
                  `${a.author?.first_name ?? ""} ${a.author?.last_name ?? ""}`.trim() ||
                  a.author?.email ||
                  "—"
                const isUrgent = a.priority === "urgent"
                return (
                  <article
                    key={a.id}
                    className={
                      "rounded-lg border bg-white px-4 py-4 " +
                      (isUrgent ? "border-red-300 ring-1 ring-red-100" : "border-slate-200")
                    }
                  >
                    <div className="flex items-start gap-3">
                      <Avatar className="h-10 w-10 border border-slate-200">
                        <AvatarFallback className="bg-blue-50 text-blue-700 text-xs font-medium">
                          {initials(a.author?.first_name ?? null, a.author?.last_name ?? null, a.author?.email ?? "")}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-semibold text-slate-900">{a.title}</h3>
                          {a.pinned && (
                            <span className="inline-flex items-center gap-1 text-[11px] uppercase tracking-wide text-amber-700">
                              <Pin className="h-3 w-3" /> Fijado
                            </span>
                          )}
                          <Badge className={priorityClass[a.priority]}>
                            {priorityLabel[a.priority]}
                          </Badge>
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {authorName} · {formatWhen(a.published_at)} ·{" "}
                          {audienceLabel[a.audience]}
                          {a.audience === "department" && a.department?.name && ` — ${a.department.name}`}
                        </div>
                        <p className="mt-3 text-sm text-slate-700 whitespace-pre-wrap">{a.body}</p>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
