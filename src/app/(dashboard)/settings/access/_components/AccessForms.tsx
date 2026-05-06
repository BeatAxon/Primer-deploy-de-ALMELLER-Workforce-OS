"use client"

import { useActionState } from "react"
import { Save, ShieldCheck } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { AccessUser } from "@/lib/access/queries"
import { permissionCatalog, roleLabels, scopeLabels } from "@/lib/access/types"
import type { AccessScope, OrgRole } from "@/lib/supabase/database.types"
import {
  setPermissionOverride,
  updateMemberAccess,
  type AccessActionState,
} from "../actions"

const initial: AccessActionState = { ok: false, error: null }
const roleOptions: OrgRole[] = ["owner", "admin", "hr_manager", "manager", "employee"]
const scopeOptions: AccessScope[] = ["company", "department", "team", "assigned", "self"]

export function MemberAccessForm({ user }: { user: AccessUser }) {
  const [state, action, pending] = useActionState(updateMemberAccess, initial)
  const name = `${user.first_name ?? ""} ${user.last_name ?? ""}`.trim() || user.email

  return (
    <form action={action} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <input type="hidden" name="profile_id" value={user.profile_id} />
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-sm font-semibold text-slate-950">{name}</p>
            <Badge className="bg-brand-gold-soft text-brand-navy hover:bg-brand-gold-soft">{roleLabels[user.role]}</Badge>
          </div>
          <p className="mt-1 truncate text-xs text-slate-500">{user.email}</p>
          <p className="mt-1 text-xs text-slate-500">
            {user.department ?? "Sin departamento"} · {user.manager_name ? `Manager: ${user.manager_name}` : "Sin manager asignado"}
          </p>
        </div>

        <div className="grid min-w-[360px] gap-3 md:grid-cols-[1fr_1fr_auto]">
          <Select name="role" label="Rol" defaultValue={user.role} disabled={pending}>
            {roleOptions.map((role) => (
              <option key={role} value={role}>{roleLabels[role]}</option>
            ))}
          </Select>
          <Select name="access_scope" label="Alcance" defaultValue={user.access_scope} disabled={pending}>
            {scopeOptions.map((scope) => (
              <option key={scope} value={scope}>{scopeLabels[scope]}</option>
            ))}
          </Select>
          <div className="flex items-end">
            <Button type="submit" disabled={pending}>
              <Save className="h-4 w-4" />
              Guardar
            </Button>
          </div>
        </div>
      </div>
      {user.overrides.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {user.overrides.map((override) => (
            <Badge
              key={override.permission_key}
              className={override.allowed ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-100" : "bg-red-100 text-red-800 hover:bg-red-100"}
            >
              {override.allowed ? "+" : "-"} {override.permission_key}
            </Badge>
          ))}
        </div>
      )}
      <Feedback state={state} />
    </form>
  )
}

export function PermissionOverrideForm({ users }: { users: AccessUser[] }) {
  const [state, action, pending] = useActionState(setPermissionOverride, initial)

  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-3 lg:grid-cols-2">
        <Select name="profile_id" label="Usuario" defaultValue={users[0]?.profile_id ?? ""} disabled={pending}>
          {users.map((user) => {
            const name = `${user.first_name ?? ""} ${user.last_name ?? ""}`.trim() || user.email
            return <option key={user.profile_id} value={user.profile_id}>{name}</option>
          })}
        </Select>
        <Select name="permission_key" label="Permiso" defaultValue="employees.read" disabled={pending}>
          {permissionCatalog.map((permission) => (
            <option key={permission.key} value={permission.key}>{permission.key}</option>
          ))}
        </Select>
        <Select name="mode" label="Override" defaultValue="allow" disabled={pending}>
          <option value="allow">Permitir explícitamente</option>
          <option value="deny">Denegar explícitamente</option>
          <option value="clear">Limpiar override</option>
        </Select>
        <div className="space-y-1.5">
          <Label htmlFor="reason">Motivo</Label>
          <Input id="reason" name="reason" placeholder="Ej. acceso temporal por auditoría" disabled={pending} />
        </div>
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={pending || users.length === 0}>
          <ShieldCheck className="h-4 w-4" />
          Aplicar permiso
        </Button>
      </div>
      <Feedback state={state} />
    </form>
  )
}

function Select({
  name,
  label,
  defaultValue,
  disabled,
  children,
}: {
  name: string
  label: string
  defaultValue: string
  disabled: boolean
  children: React.ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={name}>{label}</Label>
      <select
        id={name}
        name={name}
        defaultValue={defaultValue}
        disabled={disabled}
        className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 shadow-[0_1px_1px_rgba(7,27,51,0.02)] focus:border-brand-gold focus:outline-none focus:ring-3 focus:ring-brand-gold/25 disabled:bg-slate-50"
      >
        {children}
      </select>
    </div>
  )
}

function Feedback({ state }: { state: AccessActionState }) {
  if (state.error) {
    return <p className="mt-3 text-sm font-medium text-red-700">{state.error}</p>
  }
  if (state.ok) {
    return <p className="mt-3 text-sm font-medium text-emerald-700">Cambios auditados y guardados.</p>
  }
  return null
}
