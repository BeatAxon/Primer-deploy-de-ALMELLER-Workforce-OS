import { ShieldCheck } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { getPlatformDashboardData } from "@/lib/access/queries"
import { roleLabels } from "@/lib/access/types"
import { TenantAdminForm } from "../_components/PlatformForms"

export const dynamic = "force-dynamic"

export default async function PlatformUsersPage() {
  const data = await getPlatformDashboardData()
  const orgName = new Map(data.organizations.map((org) => [org.id, org.name]))

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
        <div className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-navy">Platform</div>
        <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">Owners y administradores</h2>
        <p className="mt-1 text-sm text-slate-500">
          Control global para roles administrativos por empresa asignada.
        </p>
      </div>

      <Card className="border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg text-slate-900">
            <ShieldCheck className="h-5 w-5 text-brand-navy" />
            Administradores por tenant
          </CardTitle>
          <CardDescription>Editar owner/admin/RR.HH. queda auditado en `audit_logs`.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {data.tenantAdmins.map((admin) => {
            const profile = Array.isArray(admin.profile) ? admin.profile[0] : admin.profile
            const name = `${profile?.first_name ?? ""} ${profile?.last_name ?? ""}`.trim() || profile?.email || "Usuario"
            return (
              <div key={`${admin.organization_id}-${admin.profile_id}`} className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-semibold text-slate-950">{name}</p>
                      <Badge className="bg-brand-gold-soft text-brand-navy hover:bg-brand-gold-soft">{roleLabels[admin.role]}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">{profile?.email}</p>
                    <p className="mt-1 text-xs text-slate-500">{orgName.get(admin.organization_id) ?? "Organización"}</p>
                  </div>
                  <TenantAdminForm
                    organizationId={admin.organization_id}
                    profileId={admin.profile_id}
                    role={admin.role}
                    status={admin.employment_status}
                  />
                </div>
              </div>
            )
          })}
        </CardContent>
      </Card>
    </div>
  )
}

