"use client"

import { useActionState } from "react"
import type { ReactNode } from "react"
import { AlertCircle, CheckCircle2, Save } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { SettingsEmployeeDetails, SettingsOrganization, SettingsProfile } from "@/lib/settings/queries"
import {
  updateOrganization,
  updateMyEmployeeDetails,
  updateProfile,
  type SettingsActionState,
} from "../actions"

const initial: SettingsActionState = { ok: false, error: null }

export function ProfileForm({ profile }: { profile: SettingsProfile }) {
  const [state, action, pending] = useActionState(updateProfile, initial)

  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Nombre" name="first_name" defaultValue={profile.first_name ?? ""} disabled={pending} />
        <Field label="Apellido" name="last_name" defaultValue={profile.last_name ?? ""} disabled={pending} />
      </div>
      <Field label="Avatar URL" name="avatar_url" defaultValue={profile.avatar_url ?? ""} disabled={pending} />
      <div className="space-y-1.5">
        <Label>Email</Label>
        <Input value={profile.email} disabled />
      </div>
      <Feedback state={state} />
      <Submit pending={pending} />
    </form>
  )
}

export function OrganizationForm({
  organization,
  canEdit,
}: {
  organization: SettingsOrganization | null
  canEdit: boolean
}) {
  const [state, action, pending] = useActionState(updateOrganization, initial)

  if (!organization) {
    return <p className="text-sm text-slate-500">No hay organización activa asociada a tu perfil.</p>
  }

  return (
    <form action={action} className="space-y-4">
      <Field label="Nombre" name="name" defaultValue={organization.name} disabled={pending || !canEdit} />
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Slug" name="slug" defaultValue={organization.slug ?? ""} disabled={pending || !canEdit} />
        <Field label="Dominio" name="domain" defaultValue={organization.domain ?? ""} disabled={pending || !canEdit} />
      </div>
      <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
        Plan actual: <span className="font-medium text-slate-900">{organization.plan}</span>
      </div>
      <Feedback state={state} />
      {canEdit ? <Submit pending={pending} /> : (
        <p className="text-sm text-slate-500">Solo owner/admin pueden editar datos de organización.</p>
      )}
    </form>
  )
}

export function EmployeeDetailsForm({ details }: { details: SettingsEmployeeDetails | null }) {
  const [state, action, pending] = useActionState(updateMyEmployeeDetails, initial)

  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Cédula / documento" name="identity_document" defaultValue={details?.identity_document ?? ""} disabled={pending} />
        <Field label="Teléfono personal" name="personal_phone" defaultValue={details?.personal_phone ?? ""} disabled={pending} />
        <Field label="Email personal" name="personal_email" defaultValue={details?.personal_email ?? ""} disabled={pending} />
        <Field label="Fecha de nacimiento" name="birth_date" type="date" defaultValue={details?.birth_date ?? ""} disabled={pending} />
        <Field label="Nacionalidad" name="nationality" defaultValue={details?.nationality ?? ""} disabled={pending} />
        <SelectField label="Estado civil" name="marital_status" defaultValue={details?.marital_status ?? ""} disabled={pending}>
          <option value="">No especificado</option>
          <option value="single">Soltero/a</option>
          <option value="married">Casado/a</option>
          <option value="divorced">Divorciado/a</option>
          <option value="widowed">Viudo/a</option>
          <option value="domestic_partnership">Unión de hecho</option>
          <option value="other">Otro</option>
        </SelectField>
        <SelectField label="Modalidad laboral" name="work_modality" defaultValue={details?.work_modality ?? "onsite"} disabled={pending}>
          <option value="onsite">Presencial</option>
          <option value="hybrid">Híbrida</option>
          <option value="remote">Remota</option>
          <option value="field">Campo</option>
        </SelectField>
        <SelectField label="Forma de pago" name="payment_method" defaultValue={details?.payment_method ?? ""} disabled={pending}>
          <option value="">No especificada</option>
          <option value="bank_transfer">Transferencia bancaria</option>
          <option value="cash">Efectivo</option>
          <option value="check">Cheque</option>
          <option value="other">Otro</option>
        </SelectField>
        <Field label="Banco" name="bank_name" defaultValue={details?.bank_name ?? ""} disabled={pending} />
        <Field label="Cuenta bancaria" name="bank_account_number" defaultValue={details?.bank_account_number ?? ""} disabled={pending} />
        <Field label="Contacto emergencia" name="emergency_contact_name" defaultValue={details?.emergency_contact_name ?? ""} disabled={pending} />
        <Field label="Relación contacto" name="emergency_contact_relationship" defaultValue={details?.emergency_contact_relationship ?? ""} disabled={pending} />
        <Field label="Teléfono emergencia" name="emergency_phone" defaultValue={details?.emergency_phone ?? ""} disabled={pending} />
      </div>
      <Field label="Dirección" name="address" defaultValue={details?.address ?? ""} disabled={pending} />
      <Feedback state={state} />
      <Submit pending={pending} />
    </form>
  )
}

function Field({
  label,
  name,
  defaultValue,
  disabled,
  type = "text",
}: {
  label: string
  name: string
  defaultValue: string
  disabled: boolean
  type?: string
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} type={type} defaultValue={defaultValue} disabled={disabled} />
    </div>
  )
}

function SelectField({
  label,
  name,
  defaultValue,
  disabled,
  children,
}: {
  label: string
  name: string
  defaultValue: string
  disabled: boolean
  children: ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={name}>{label}</Label>
      <select
        id={name}
        name={name}
        defaultValue={defaultValue}
        disabled={disabled}
        className="h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 disabled:bg-slate-50"
      >
        {children}
      </select>
    </div>
  )
}

function Submit({ pending }: { pending: boolean }) {
  return (
    <div className="flex justify-end">
      <Button type="submit" disabled={pending} className="bg-blue-600 text-white hover:bg-blue-700">
        <Save className="mr-2 h-4 w-4" />
        {pending ? "Guardando..." : "Guardar"}
      </Button>
    </div>
  )
}

function Feedback({ state }: { state: SettingsActionState }) {
  if (state.error) {
    return (
      <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{state.error}</span>
      </div>
    )
  }
  if (state.ok) {
    return (
      <div className="flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
        <span>Cambios guardados.</span>
      </div>
    )
  }
  return null
}
