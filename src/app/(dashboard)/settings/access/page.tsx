import { Activity, LockKeyhole, SlidersHorizontal, UsersRound } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { getAccessConsoleData } from "@/lib/access/queries"
import { permissionCatalog, roleLabels, scopeLabels } from "@/lib/access/types"
import { MemberAccessForm, PermissionOverrideForm } from "./_components/AccessForms"

export const dynamic = "force-dynamic"

export default async function AccessSettingsPage() {
  const data = await getAccessConsoleData()
  const enabledModules = new Set(data.modules.filter((module) => module.enabled).map((module) => module.module_key))
  const explicitOverrides = data.users.reduce((sum, user) => sum + user.overrides.length, 0)

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-navy">Gobierno de acceso</div>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">Roles, permisos y alcance operativo</h2>
            <p className="mt-1 text-sm text-slate-500">
              Control granular por usuario dentro del tenant activo, con overrides auditables.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge className="bg-brand-gold-soft text-brand-navy hover:bg-brand-gold-soft">{data.users.length} usuarios</Badge>
            <Badge className="bg-slate-100 text-slate-700 hover:bg-slate-100">{explicitOverrides} overrides</Badge>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Summary icon={<UsersRound className="h-4 w-4" />} label="Usuarios gobernados" value={data.users.length} />
        <Summary icon={<LockKeyhole className="h-4 w-4" />} label="Permisos catalogados" value={permissionCatalog.length} />
        <Summary icon={<SlidersHorizontal className="h-4 w-4" />} label="Módulos activos" value={enabledModules.size || "Base"} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg text-slate-900">Personas y alcance real</CardTitle>
            <CardDescription>
              Ajusta rol y scope sin cambiar la identidad global del usuario.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.users.map((user) => (
              <MemberAccessForm key={user.profile_id} user={user} />
            ))}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card className="border-slate-200 shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg text-slate-900">Override granular</CardTitle>
              <CardDescription>
                Usa overrides solo para excepciones explícitas; el rol sigue siendo la base.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <PermissionOverrideForm users={data.users} />
            </CardContent>
          </Card>

          <Card className="border-slate-200 shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg text-slate-900">Matriz RBAC base</CardTitle>
              <CardDescription>Permisos habilitados por rol en esta organización.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {(["owner", "admin", "hr_manager", "manager", "employee"] as const).map((role) => {
                const count = data.rolePermissions.filter((row) => row.role === role && row.allowed).length
                return (
                  <div key={role} className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2">
                    <span className="text-sm font-semibold text-slate-800">{roleLabels[role]}</span>
                    <Badge className="bg-slate-100 text-slate-700 hover:bg-slate-100">{count} permisos</Badge>
                  </div>
                )
              })}
            </CardContent>
          </Card>
        </div>
      </div>

      <Card className="border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg text-slate-900">
            <Activity className="h-5 w-5 text-brand-navy" />
            Auditoría reciente
          </CardTitle>
          <CardDescription>Cambios sensibles de acceso y gobierno dentro del tenant.</CardDescription>
        </CardHeader>
        <CardContent>
          {data.auditLogs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center text-sm text-slate-500">
              Aún no hay eventos de auditoría visibles.
            </div>
          ) : (
            <div className="space-y-2">
              {data.auditLogs.map((log) => (
                <div key={log.id} className="grid gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 md:grid-cols-[1fr_auto] md:items-center">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{log.action}</p>
                    <p className="text-xs text-slate-500">{log.target_table ?? "sistema"} · {log.target_id ?? "sin target"}</p>
                  </div>
                  <span className="text-xs text-slate-500">{new Date(log.created_at).toLocaleString("es-EC")}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg text-slate-900">Catálogo de permisos</CardTitle>
          <CardDescription>Acciones soportadas por la capa granular.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {permissionCatalog.map((permission) => (
            <div key={permission.key} className="rounded-lg border border-slate-200 bg-white px-3 py-3">
              <div className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">{permission.module}</div>
              <p className="mt-1 text-sm font-semibold text-slate-900">{permission.key}</p>
              <p className="mt-1 text-xs text-slate-500">{permission.description}</p>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card className="border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg text-slate-900">Scopes soportados</CardTitle>
          <CardDescription>El scope define hasta dónde llega una acción permitida.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-2 md:grid-cols-5">
          {Object.entries(scopeLabels).map(([key, label]) => (
            <div key={key} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-center text-sm font-medium text-slate-700">
              {label}
            </div>
          ))}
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

