"use client"

import { useActionState } from "react"
import { Save } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import type { OrgRole } from "@/lib/supabase/database.types"
import { roleLabels } from "@/lib/access/types"
import { updateTenantAdmin, type PlatformActionState } from "../actions"

const initial: PlatformActionState = { ok: false, error: null }
const roles: OrgRole[] = ["owner", "admin", "hr_manager"]

export function TenantAdminForm({
  organizationId,
  profileId,
  role,
  status,
}: {
  organizationId: string
  profileId: string
  role: OrgRole
  status: string
}) {
  const [state, action, pending] = useActionState(updateTenantAdmin, initial)

  return (
    <form action={action} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="organization_id" value={organizationId} />
      <input type="hidden" name="profile_id" value={profileId} />
      <Select name="role" label="Rol" defaultValue={role} disabled={pending}>
        {roles.map((item) => (
          <option key={item} value={item}>{roleLabels[item]}</option>
        ))}
      </Select>
      <Select name="employment_status" label="Estado" defaultValue={status} disabled={pending}>
        <option value="active">Activo</option>
        <option value="suspended">Suspendido</option>
      </Select>
      <Button type="submit" size="sm" disabled={pending}>
        <Save className="h-3.5 w-3.5" />
        Guardar
      </Button>
      {state.error && <span className="basis-full text-xs font-medium text-red-700">{state.error}</span>}
      {state.ok && <span className="basis-full text-xs font-medium text-emerald-700">Actualizado y auditado.</span>}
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
    <div className="space-y-1">
      <Label htmlFor={`${name}-${defaultValue}`} className="text-[11px] text-slate-500">{label}</Label>
      <select
        id={`${name}-${defaultValue}`}
        name={name}
        defaultValue={defaultValue}
        disabled={disabled}
        className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 focus:border-brand-gold focus:outline-none focus:ring-2 focus:ring-brand-gold/25"
      >
        {children}
      </select>
    </div>
  )
}

