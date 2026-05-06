import { Activity, Building2, ShieldCheck, UsersRound } from "lucide-react"
import Link from "next/link"

import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { getPlatformDashboardData } from "@/lib/access/queries"
import { roleLabels } from "@/lib/access/types"
import { switchOrganization } from "./actions"
import { TenantAdminForm } from "./_components/PlatformForms"

export const dynamic = "force-dynamic"

export default async function PlatformPage() {
  const data = await getPlatformDashboardData()
  const orgName = new Map(data.organizations.map((org) => [org.id, org.name]))

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-navy">Platform governance</div>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">Control global multiempresa</h2>
            <p className="mt-1 text-sm text-slate-500">
              Vista de empresas asignadas, owners/admins y auditoría crítica.
            </p>
          </div>
          <Badge className="bg-brand-gold-soft text-brand-navy hover:bg-brand-gold-soft">
            Superadministrador global
          </Badge>
          <div className="flex flex-wrap gap-2">
            <Link href="/platform/organizations" className={buttonVariants({ variant: "outline" })}>Empresas</Link>
            <Link href="/platform/users" className={buttonVariants({ variant: "outline" })}>Admins</Link>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Summary icon={<Building2 className="h-4 w-4" />} label="Empresas asignadas" value={data.organizations.length} />
        <Summary icon={<UsersRound className="h-4 w-4" />} label="Owners/Admins visibles" value={data.tenantAdmins.length} />
        <Summary icon={<Activity className="h-4 w-4" />} label="Eventos auditados" value={data.auditLogs.length} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.85fr_1.15fr]">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg text-slate-900">
              <Building2 className="h-5 w-5 text-brand-navy" />
              Selector de empresa
            </CardTitle>
            <CardDescription>Cambia el tenant activo para operar con RLS de organización.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.organizations.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center text-sm text-slate-500">
                Este superadmin todavía no tiene empresas asignadas.
              </div>
            ) : (
              data.organizations.map((org) => (
                <form
                  action={switchOrganization}
                  key={org.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3"
                >
                  <input type="hidden" name="organization_id" value={org.id} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-950">{org.name}</p>
                    <p className="truncate text-xs text-slate-500">
                      {org.slug ?? "sin slug"} · {org.domain ?? "sin dominio"} · {org.plan}
                    </p>
                  </div>
                  <Button type="submit" size="sm">
                    Entrar
                  </Button>
                </form>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg text-slate-900">
              <ShieldCheck className="h-5 w-5 text-brand-navy" />
              Owners y administradores
            </CardTitle>
            <CardDescription>Control superior para editar/suspender administradores por empresa.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.tenantAdmins.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center text-sm text-slate-500">
                No hay administradores visibles en las empresas asignadas.
              </div>
            ) : (
              data.tenantAdmins.map((admin) => {
                const profile = Array.isArray(admin.profile) ? admin.profile[0] : admin.profile
                const name = `${profile?.first_name ?? ""} ${profile?.last_name ?? ""}`.trim() || profile?.email || "Usuario"
                return (
                  <div key={`${admin.organization_id}-${admin.profile_id}`} className="rounded-xl border border-slate-200 bg-white p-4">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-semibold text-slate-950">{name}</p>
                          <Badge className="bg-slate-100 text-slate-700 hover:bg-slate-100">{roleLabels[admin.role]}</Badge>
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
              })
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg text-slate-900">Auditoría global reciente</CardTitle>
          <CardDescription>Eventos sensibles de las empresas asignadas al superadministrador.</CardDescription>
        </CardHeader>
        <CardContent>
          {data.auditLogs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center text-sm text-slate-500">
              Aún no hay actividad crítica visible.
            </div>
          ) : (
            <div className="space-y-2">
              {data.auditLogs.map((log) => (
                <div key={log.id} className="grid gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 md:grid-cols-[1fr_auto] md:items-center">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{log.action}</p>
                    <p className="text-xs text-slate-500">
                      {log.organization_id ? orgName.get(log.organization_id) : "Global"} · {log.target_table ?? "sistema"}
                    </p>
                  </div>
                  <span className="text-xs text-slate-500">{new Date(log.created_at).toLocaleString("es-EC")}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function Summary({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <Card className="border-slate-200 shadow-sm">
      <CardContent className="flex items-center gap-3 p-4">
        <div className="rounded-lg bg-brand-navy p-2 text-white">{icon}</div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">{label}</p>
          <p className="mt-1 text-2xl font-bold text-slate-950">{value}</p>
        </div>
      </CardContent>
    </Card>
  )
}
