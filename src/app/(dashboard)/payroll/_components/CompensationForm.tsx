"use client"

import { useActionState } from "react"
import type { ReactNode } from "react"
import { Banknote, CalendarClock, FileCheck2, Save, ShieldCheck } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { upsertCompensation, type PayrollActionState } from "../actions"
import type { CompensationRow, ContractTypeOption, PayrollEmployee } from "@/lib/payroll/queries"

const initialState: PayrollActionState = { ok: false, message: "" }

const selectClass =
  "h-9 rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-700 " +
  "focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"

export function CompensationForm({
  employee,
  compensation,
  certificateAccessAllowed,
  contractTypes,
}: {
  employee: PayrollEmployee
  compensation: CompensationRow | null
  certificateAccessAllowed: boolean
  contractTypes: ContractTypeOption[]
}) {
  const [state, formAction, pending] = useActionState(upsertCompensation, initialState)

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="profile_id" value={employee.profile_id} />

      <Section icon={<Banknote className="h-4 w-4" />} title="Compensación base">
        <div className="grid gap-4 md:grid-cols-2">
        <Field label="Salario base mensual">
          <Input
            name="base_salary_monthly"
            type="number"
            min="0"
            step="0.01"
            defaultValue={compensation?.base_salary_monthly ?? 0}
          />
        </Field>

        <Field label="Tipo de contrato">
          <select name="contract_type" className={selectClass} defaultValue={compensation?.contract_type ?? "full_time"}>
            <option value="full_time">Tiempo completo</option>
            <option value="part_time">Tiempo parcial</option>
            <option value="contractor">Servicios/contratista</option>
            <option value="intern">Práctica</option>
          </select>
        </Field>

        <Field label="Régimen de pago">
          <select name="payroll_regime" className={selectClass} defaultValue={compensation?.payroll_regime ?? "employee"}>
            <option value="employee">Relación de dependencia</option>
            <option value="contractor_invoice">Servicios con factura</option>
          </select>
        </Field>

        <Field label="Tipo legal de contrato Ecuador">
          <select
            name="ecuador_contract_type"
            className={selectClass}
            defaultValue={compensation?.ecuador_contract_type ?? "indefinite"}
          >
            {contractTypes.map((contractType) => (
              <option key={contractType.code} value={contractType.code}>
                {contractType.label}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Jornada semanal">
          <Input
            name="weekly_hours"
            type="number"
            min="1"
            max="80"
            step="0.25"
            defaultValue={compensation?.weekly_hours ?? 40}
          />
        </Field>

        <Field label="Modalidad laboral">
          <select name="work_modality" className={selectClass} defaultValue={employee.work_modality ?? "onsite"}>
            <option value="onsite">Presencial</option>
            <option value="hybrid">Híbrida</option>
            <option value="remote">Remota</option>
            <option value="field">Campo</option>
          </select>
        </Field>

        <Field label="Vigente desde">
          <Input
            name="effective_from"
            type="date"
            defaultValue={compensation?.effective_from ?? employee.hire_date ?? new Date().toISOString().slice(0, 10)}
          />
        </Field>

        <Field label="Inicio de contrato">
          <Input
            name="contract_starts_on"
            type="date"
            defaultValue={compensation?.contract_starts_on ?? employee.hire_date ?? ""}
          />
        </Field>

        <Field label="Fin de contrato">
          <Input name="contract_ends_on" type="date" defaultValue={compensation?.contract_ends_on ?? ""} />
        </Field>
        </div>
      </Section>

      <Section icon={<FileCheck2 className="h-4 w-4" />} title="Bonos, descuentos y retenciones">
        <div className="grid gap-4 md:grid-cols-2">
        <Field label="Bono fijo">
          <Input name="fixed_bonus" type="number" min="0" step="0.01" defaultValue={compensation?.fixed_bonus ?? 0} />
        </Field>

        <Field label="Descuento fijo">
          <Input
            name="fixed_discount"
            type="number"
            min="0"
            step="0.01"
            defaultValue={compensation?.fixed_discount ?? 0}
          />
        </Field>

        <Field label="Retención IR mensual">
          <Input
            name="income_tax_withholding"
            type="number"
            min="0"
            step="0.01"
            defaultValue={compensation?.income_tax_withholding ?? 0}
          />
        </Field>

        <Field label="Retención por factura">
          <Input
            name="contractor_tax_withholding"
            type="number"
            min="0"
            step="0.01"
            defaultValue={compensation?.contractor_tax_withholding ?? 0}
          />
        </Field>
      </div>
      </Section>

      <Section icon={<ShieldCheck className="h-4 w-4" />} title="Beneficios y obligaciones Ecuador">
        <div className="grid gap-3 sm:grid-cols-2">
        <Check name="iess_applicable" label="Aplica aporte IESS" defaultChecked={compensation?.iess_applicable ?? true} />
        <Check name="accrues_thirteenth" label="Acumula décimo tercero" defaultChecked={compensation?.accrues_thirteenth ?? true} />
        <Check name="accrues_fourteenth" label="Acumula décimo cuarto" defaultChecked={compensation?.accrues_fourteenth ?? true} />
        <Check name="reserve_fund_monthly" label="Paga fondo de reserva mensual" defaultChecked={compensation?.reserve_fund_monthly ?? false} />
      </div>
      </Section>

      <Section icon={<CalendarClock className="h-4 w-4" />} title="Alertas contractuales">
        <div className="grid gap-4 md:grid-cols-2">
        <Check name="probation_enabled" label="Tiene período de prueba" defaultChecked={compensation?.probation_enabled ?? false} />
        <Field label="Fin de período de prueba">
          <Input name="probation_ends_on" type="date" defaultValue={compensation?.probation_ends_on ?? ""} />
        </Field>
        <Field label="Avisar prueba antes de">
          <Input
            name="probation_alert_days_before"
            type="number"
            min="1"
            max="60"
            defaultValue={compensation?.probation_alert_days_before ?? 7}
          />
        </Field>
        <Field label="Avisar vencimiento antes de">
          <Input
            name="supervisor_alert_days_before"
            type="number"
            min="1"
            max="120"
            defaultValue={compensation?.supervisor_alert_days_before ?? 30}
          />
        </Field>
      </div>
      </Section>

      <div className="rounded-lg border border-blue-100 bg-blue-50 p-4">
        <Check name="certificate_access" label="Permitir certificado interno de aportes para esta persona" defaultChecked={certificateAccessAllowed} />
        <p className="mt-2 text-xs text-blue-700">
          Este certificado es interno de ALMELLER y no reemplaza certificados oficiales emitidos por IESS.
        </p>
      </div>

      <Field label="Notas internas">
        <textarea
          name="notes"
          rows={3}
          defaultValue={compensation?.notes ?? ""}
          placeholder="Observaciones de nómina, acuerdos internos o aclaraciones del cálculo."
          className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
        />
      </Field>

      <div className="flex items-center justify-between gap-3">
        <p className={state.message ? (state.ok ? "text-sm text-emerald-600" : "text-sm text-red-600") : "text-sm text-slate-500"}>
          {state.message || "Los cambios se guardan en Supabase y recalculan el período."}
        </p>
        <Button type="submit" disabled={pending}>
          <Save className="h-4 w-4" />
          Guardar
        </Button>
      </div>
    </form>
  )
}

function Section({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <section className="space-y-4 rounded-lg border border-slate-200 bg-slate-50/60 p-4">
      <div className="flex items-center gap-2">
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[color:var(--brand-gold-soft)] text-[color:var(--brand-navy)]">
          {icon}
        </span>
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      </div>
      {children}
    </section>
  )
}

function Check({
  name,
  label,
  defaultChecked,
}: {
  name: string
  label: string
  defaultChecked: boolean
}) {
  return (
    <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        className="h-4 w-4 rounded border-slate-300 text-blue-600"
      />
      {label}
    </label>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium uppercase tracking-[0.14em] text-slate-500">{label}</Label>
      {children}
    </div>
  )
}
