import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

import { requireMembership } from "@/lib/auth/session"
import {
  canApprove,
  countByStatus,
  listMyRequests,
  listTeamRequests,
  type LeaveStatus,
  type LeaveType,
} from "@/lib/leave-requests/queries"
import { CreateRequestForm } from "./_components/CreateRequestForm"
import { MyRequestsList } from "./_components/MyRequestsList"
import { InboxFilters } from "./_components/InboxFilters"
import { TeamInbox } from "./_components/TeamInbox"

export const dynamic = "force-dynamic"

type SP = Promise<{
  status?: string
  type?: string
  from?: string
  to?: string
}>

const validStatus: LeaveStatus[] = ["pending", "approved", "rejected", "cancelled"]
const validType: LeaveType[] = ["vacation", "sick", "personal", "remote", "unpaid", "other"]

export default async function LeaveRequestsPage({ searchParams }: { searchParams: SP }) {
  const session = await requireMembership()
  const sp = await searchParams

  const showInbox = canApprove(session.role)

  const mine = await listMyRequests()

  const status = (sp.status && (validStatus as string[]).includes(sp.status)
    ? sp.status
    : sp.status === "all"
      ? "all"
      : "pending") as LeaveStatus | "all"
  const type = (sp.type && (validType as string[]).includes(sp.type) ? sp.type : "all") as
    | LeaveType
    | "all"

  const team = showInbox
    ? await listTeamRequests({
        status,
        type,
        from: sp.from || undefined,
        to: sp.to || undefined,
      })
    : []

  const teamCounts = showInbox ? countByStatus(team) : null

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Requerimientos</h2>
        <p className="text-slate-500">
          Vacaciones, permisos y trabajo remoto. Flujo de solicitud y aprobación.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg text-slate-900">Nueva solicitud</CardTitle>
            <CardDescription>
              Completa el formulario. Tu manager y RR.HH. recibirán la solicitud pendiente.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CreateRequestForm />
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg text-slate-900">Mis solicitudes</CardTitle>
            <CardDescription>
              Historial y estado de los requerimientos que has enviado.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <MyRequestsList rows={mine} />
          </CardContent>
        </Card>
      </div>

      {showInbox && teamCounts && (
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <CardTitle className="text-lg text-slate-900">
                  Bandeja de aprobación
                </CardTitle>
                <CardDescription>
                  Solicitudes de toda la organización. Aprueba o rechaza con un comentario.
                </CardDescription>
              </div>
              <div className="flex gap-2 text-xs">
                <Pill label="Pendientes" value={teamCounts.pending} tone="amber" />
                <Pill label="Aprobadas" value={teamCounts.approved} tone="emerald" />
                <Pill label="Rechazadas" value={teamCounts.rejected} tone="red" />
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <InboxFilters />
            <TeamInbox rows={team} />
          </CardContent>
        </Card>
      )}
    </div>
  )
}

const toneMap: Record<string, string> = {
  amber: "bg-amber-50 text-amber-700 border-amber-200",
  emerald: "bg-emerald-50 text-emerald-700 border-emerald-200",
  red: "bg-red-50 text-red-700 border-red-200",
}

function Pill({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 ${toneMap[tone]}`}>
      <span className="font-semibold tabular-nums">{value}</span>
      <span className="text-[11px] uppercase tracking-wide">{label}</span>
    </span>
  )
}
