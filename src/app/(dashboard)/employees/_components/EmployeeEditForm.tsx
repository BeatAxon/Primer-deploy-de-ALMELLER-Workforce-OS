"use client"

import { useActionState, useEffect, useRef } from "react"
import type { ReactNode } from "react"
import { AlertCircle, CheckCircle2, Save } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { EmployeeContractTypeOption, EmployeeWithManager } from "@/lib/employees/queries"
import { updateEmployee, type EmployeeActionState } from "../actions"

const initial: EmployeeActionState = { ok: false, error: null }

const selectClass =
  "h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-700 " +
  "focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"

export function EmployeeEditForm({
  employee,
  departments,
  contractTypes,
}: {
  employee: EmployeeWithManager
  departments: { id: string; name: string }[]
  contractTypes: EmployeeContractTypeOption[]
}) {
  const [state, formAction, pending] = useActionState(updateEmployee, initial)
  const ref = useRef<HTMLFormElement>(null)

  useEffect(() => {
    if (state.ok) ref.current?.scrollIntoView({ block: "nearest" })
  }, [state.ok])

  return (
    <form ref={ref} action={formAction} className="space-y-5">
      <input type="hidden" name="profile_id" value={employee.profile_id} />

      <Section title="Identidad">
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Nombre" name="first_name" defaultValue={employee.profile.first_name ?? ""} disabled={pending} />
          <Field label="Apellido" name="last_name" defaultValue={employee.profile.last_name ?? ""} disabled={pending} />
          <Field label="Cédula / documento" name="identity_document" defaultValue={employee.details?.identity_document ?? ""} disabled={pending} />
          <Field label="Avatar URL" name="avatar_url" defaultValue={employee.profile.avatar_url ?? ""} disabled={pending} />
          <Field label="Email personal" name="personal_email" type="email" defaultValue={employee.details?.personal_email ?? ""} disabled={pending} />
          <Field label="Teléfono personal" name="personal_phone" defaultValue={employee.details?.personal_phone ?? ""} disabled={pending} />
          <Field label="Fecha de nacimiento" name="birth_date" type="date" defaultValue={employee.details?.birth_date ?? ""} disabled={pending} />
          <Field label="Nacionalidad" name="nationality" defaultValue={employee.details?.nationality ?? ""} disabled={pending} />
          <SelectField label="Estado civil" name="marital_status" defaultValue={employee.details?.marital_status ?? ""} disabled={pending}>
            <option value="">No especificado</option>
            <option value="single">Soltero/a</option>
            <option value="married">Casado/a</option>
            <option value="divorced">Divorciado/a</option>
            <option value="widowed">Viudo/a</option>
            <option value="domestic_partnership">Unión de hecho</option>
            <option value="other">Otro</option>
          </SelectField>
          <Field label="Dirección" name="address" defaultValue={employee.details?.address ?? ""} disabled={pending} />
        </div>
      </Section>

      <Section title="Datos laborales">
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Cargo" name="job_title" defaultValue={employee.job_title ?? ""} disabled={pending} />
          <SelectField label="Departamento" name="department_id" defaultValue={employee.department?.id ?? ""} disabled={pending}>
            <option value="">Sin departamento</option>
            {departments.map((department) => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
          </SelectField>
          <Field label="Fecha de ingreso" name="hire_date" type="date" defaultValue={employee.hire_date ?? ""} disabled={pending} />
          <Field label="Fecha de salida" name="terminated_at" type="date" defaultValue={employee.terminated_at ?? ""} disabled={pending} />
          <SelectField label="Estado laboral" name="employment_status" defaultValue={employee.employment_status} disabled={pending}>
            <option value="active">Activo</option>
            <option value="on_leave">De permiso</option>
            <option value="suspended">Suspendido</option>
            <option value="terminated">Desvinculado</option>
          </SelectField>
          <SelectField label="Modalidad laboral" name="work_modality" defaultValue={employee.details?.work_modality ?? "onsite"} disabled={pending}>
            <option value="onsite">Presencial</option>
            <option value="hybrid">Híbrida</option>
            <option value="remote">Remota</option>
            <option value="field">Campo</option>
          </SelectField>
        </div>
      </Section>

      <Section title="Compensación">
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Salario base" name="base_salary_monthly" type="number" defaultValue={String(employee.compensation?.base_salary_monthly ?? 0)} disabled={pending} />
          <SelectField label="Tipo payroll" name="contract_type" defaultValue={employee.compensation?.contract_type ?? "full_time"} disabled={pending}>
            <option value="full_time">Tiempo completo</option>
            <option value="part_time">Tiempo parcial</option>
            <option value="contractor">Servicios / factura</option>
            <option value="intern">Pasante</option>
          </SelectField>
          <SelectField label="Contrato legal Ecuador" name="ecuador_contract_type" defaultValue={employee.compensation?.ecuador_contract_type ?? "indefinite"} disabled={pending}>
            {contractTypes.map((contract) => (
              <option key={contract.code} value={contract.code}>
                {contract.label}
              </option>
            ))}
          </SelectField>
          <SelectField label="Forma de pago" name="payment_method" defaultValue={employee.details?.payment_method ?? ""} disabled={pending}>
            <option value="">No especificada</option>
            <option value="bank_transfer">Transferencia bancaria</option>
            <option value="cash">Efectivo</option>
            <option value="check">Cheque</option>
            <option value="other">Otro</option>
          </SelectField>
          <Field label="Banco" name="bank_name" defaultValue={employee.details?.bank_name ?? ""} disabled={pending} />
          <Field label="Cuenta bancaria" name="bank_account_number" defaultValue={employee.details?.bank_account_number ?? ""} disabled={pending} />
        </div>
      </Section>

      <Section title="Emergencia y HR">
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Contacto de emergencia" name="emergency_contact_name" defaultValue={employee.details?.emergency_contact_name ?? ""} disabled={pending} />
          <Field label="Relación" name="emergency_contact_relationship" defaultValue={employee.details?.emergency_contact_relationship ?? ""} disabled={pending} />
          <Field label="Teléfono emergencia" name="emergency_phone" defaultValue={employee.details?.emergency_phone ?? ""} disabled={pending} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="hr_observations">Observaciones HR</Label>
          <textarea
            id="hr_observations"
            name="hr_observations"
            rows={4}
            defaultValue={employee.hrPrivate?.hr_observations ?? ""}
            disabled={pending}
            className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 disabled:bg-slate-50"
          />
        </div>
      </Section>

      {state.error && (
        <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{state.error}</span>
        </div>
      )}
      {state.ok && (
        <div className="flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Cambios guardados.</span>
        </div>
      )}

      <div className="flex justify-end">
        <Button type="submit" disabled={pending} className="bg-blue-600 text-white hover:bg-blue-700">
          <Save className="mr-2 h-4 w-4" />
          {pending ? "Guardando..." : "Guardar cambios"}
        </Button>
      </div>
    </form>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/50 p-4">
      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      {children}
    </section>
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
      <select id={name} name={name} defaultValue={defaultValue} disabled={disabled} className={selectClass}>
        {children}
      </select>
    </div>
  )
}
