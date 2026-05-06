import { Building2 } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { getPlatformDashboardData } from "@/lib/access/queries"
import { switchOrganization } from "../actions"

export const dynamic = "force-dynamic"

export default async function PlatformOrganizationsPage() {
  const data = await getPlatformDashboardData()

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
        <div className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-navy">Platform</div>
        <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">Empresas asignadas</h2>
        <p className="mt-1 text-sm text-slate-500">
          Cambia de tenant activo y valida el alcance multiempresa del superadministrador.
        </p>
      </div>

      <Card className="border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg text-slate-900">
            <Building2 className="h-5 w-5 text-brand-navy" />
            Organizaciones
          </CardTitle>
          <CardDescription>{data.organizations.length} empresas disponibles para tu perfil global.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {data.organizations.map((org) => (
            <form
              action={switchOrganization}
              key={org.id}
              className="grid gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 md:grid-cols-[1fr_auto] md:items-center"
            >
              <input type="hidden" name="organization_id" value={org.id} />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-sm font-semibold text-slate-950">{org.name}</p>
                  <Badge className="bg-slate-100 text-slate-700 hover:bg-slate-100">{org.plan}</Badge>
                </div>
                <p className="mt-1 truncate text-xs text-slate-500">
                  {org.slug ?? "sin slug"} · {org.domain ?? "sin dominio"}
                </p>
              </div>
              <Button type="submit" size="sm">Entrar</Button>
            </form>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}

