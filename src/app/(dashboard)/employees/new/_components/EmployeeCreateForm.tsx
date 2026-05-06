"use client"

import { useRouter } from "next/navigation"
import { useActionState, useEffect } from "react"
import type { ReactNode } from "react"
import {
  BriefcaseBusiness,
  CheckCircle2,
  CircleDollarSign,
  IdCard,
  KeyRound,
  Loader2,
  PhoneCall,
  ShieldCheck,
  UserPlus,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { createEmployee, type CreateEmployeeState } from "../../actions"
import type { EmployeeContractTypeOption, EmployeeWithManager, OrgRole } from "@/lib/employees/queries"

type Department = { id: string; name: string }

const initialState: CreateEmployeeState = {
  ok: false,
  error: null,
  profileId: null,
  invitationSent: false,
}

const selectClass =
  "h-9 rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-700 " +
  "focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"

export function EmployeeCreateForm({
  departments,
  managers,
  currentRole,
  contractTypes,
}: {
  departments: Department[]
  managers: EmployeeWithManager[]
  currentRole: OrgRole
  contractTypes: EmployeeContractTypeOption[]
}) {
  const router = useRouter()
  const [state, formAction, pending] = useActionState(createEmployee, initialState)

  useEffect(() => {
    if (!state.ok || !state.profileId) return
    const timer = window.setTimeout(() => router.push(`/employees/${state.profileId}`), 900)
    return () => window.clearTimeout(timer)
  }, [router, state.ok, state.profileId])

  const roleOptions: Array<{ value: OrgRole; label: string }> = [
    ...(currentRole === "owner"
      ? [
          { value: "owner" as OrgRole, label: "Owner" },
          { value: "admin" as OrgRole, label: "Admin" },
        ]
      : []),
    ...(currentRole === "owner" || currentRole === "admin"
      ? [{ value: "hr_manager" as OrgRole, label: "RR.HH." }]
      : []),
    { value: "manager", label: "Manager" },
    { value: "employee", label: "Empleado" },
  ]

  return (
    <form action={formAction} className="space-y-6">
      <FormSection
        icon={<IdCard className="h-4 w-4" />}
        title="Datos personales"
        description="Identificación y datos de contacto para el expediente laboral."
      >
        <div className="grid gap-4 md:grid-cols-2">
        <Field label="Nombres">
          <Input name="first_name" required minLength={2} placeholder="Ana María" />
        </Field>
        <Field label="Apellidos">
          <Input name="last_name" required minLength={2} placeholder="Zambrano Vera" />
        </Field>
        <Field label="Email personal">
          <Input name="personal_email" type="email" placeholder="ana.personal@email.com" />
        </Field>
        <Field label="Cédula / documento">
          <Input name="identity_document" placeholder="0912345678" />
        </Field>
        <Field label="Avatar / foto URL">
          <Input name="avatar_url" type="url" placeholder="https://..." />
        </Field>
        <Field label="Fecha de nacimiento">
          <Input name="birth_date" type="date" />
        </Field>
        <Field label="Nacionalidad">
          <Input name="nationality" placeholder="Ecuatoriana" />
        </Field>
        <Field label="Estado civil">
          <select name="marital_status" className={selectClass} defaultValue="">
            <option value="">No especificado</option>
            <option value="single">Soltero/a</option>
            <option value="married">Casado/a</option>
            <option value="divorced">Divorciado/a</option>
            <option value="widowed">Viudo/a</option>
            <option value="domestic_partnership">Unión de hecho</option>
            <option value="other">Otro</option>
          </select>
        </Field>
        <Field label="Teléfono personal">
          <Input name="personal_phone" placeholder="+593..." />
        </Field>
        <Field label="Dirección">
          <Input name="address" placeholder="Ciudad, calle principal..." />
        </Field>
      </div>
      </FormSection>

      <FormSection
        icon={<BriefcaseBusiness className="h-4 w-4" />}
        title="Datos laborales"
        description="Posición, estructura organizacional, supervisor y ciclo laboral."
      >
        <div className="grid gap-4 md:grid-cols-2">
        <Field label="Departamento">
          <select name="department_id" className={selectClass} defaultValue="">
            <option value="">Sin departamento</option>
            {departments.map((department) => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Cargo">
          <Input name="job_title" required placeholder="Analista de operaciones" />
        </Field>
        <Field label="Manager / supervisor">
          <select name="manager_id" className={selectClass} defaultValue="">
            <option value="">Dirección / sin supervisor</option>
            {managers.map((manager) => (
              <option key={manager.profile_id} value={manager.profile_id}>
                {employeeName(manager)}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Estado laboral">
          <select name="employment_status" className={selectClass} defaultValue="active">
            <option value="active">Activo</option>
            <option value="on_leave">De permiso</option>
            <option value="suspended">Suspendido</option>
            <option value="terminated">Desvinculado</option>
          </select>
        </Field>
        <Field label="Fecha de ingreso">
          <Input name="hire_date" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} />
        </Field>
        <Field label="Fecha de salida">
          <Input name="terminated_at" type="date" />
        </Field>
        <Field label="Modalidad laboral">
          <select name="work_modality" className={selectClass} defaultValue="onsite">
            <option value="onsite">Presencial</option>
            <option value="hybrid">Híbrida</option>
            <option value="remote">Remota</option>
            <option value="field">Campo</option>
          </select>
        </Field>
      </div>
      </FormSection>

      <FormSection
        icon={<CircleDollarSign className="h-4 w-4" />}
        title="Compensación"
        description="Configuración inicial para nómina, contrato y reportes."
      >
        <div className="grid gap-4 md:grid-cols-2">
        <Field label="Contrato legal Ecuador">
          <select name="ecuador_contract_type" className={selectClass} defaultValue="indefinite">
            {contractTypes.map((contract) => (
              <option key={contract.code} value={contract.code}>
                {contract.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Tipo payroll">
          <select name="contract_type" className={selectClass} defaultValue="full_time">
            <option value="full_time">Tiempo completo</option>
            <option value="part_time">Tiempo parcial</option>
            <option value="contractor">Servicios / factura</option>
            <option value="intern">Pasante</option>
          </select>
        </Field>
        <Field label="Salario base inicial">
          <Input name="base_salary_monthly" type="number" min="0" step="0.01" required placeholder="0.00" />
        </Field>
      </div>
      </FormSection>

      <FormSection
        icon={<PhoneCall className="h-4 w-4" />}
        title="Contacto de emergencia"
        description="Información útil para contingencias y administración interna."
      >
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Contacto de emergencia">
            <Input name="emergency_contact_name" placeholder="Nombre completo" />
          </Field>
          <Field label="Relación">
            <Input name="emergency_contact_relationship" placeholder="Madre, cónyuge, hermano..." />
          </Field>
          <Field label="Teléfono de emergencia">
            <Input name="emergency_phone" placeholder="+593..." />
          </Field>
        </div>
      </FormSection>

      <FormSection
        icon={<ShieldCheck className="h-4 w-4" />}
        title="Pago y observaciones HR"
        description="Datos administrativos sensibles visibles para owner/admin/RR.HH."
      >
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Forma de pago">
            <select name="payment_method" className={selectClass} defaultValue="">
              <option value="">No especificada</option>
              <option value="bank_transfer">Transferencia bancaria</option>
              <option value="cash">Efectivo</option>
              <option value="check">Cheque</option>
              <option value="other">Otro</option>
            </select>
          </Field>
          <Field label="Banco">
            <Input name="bank_name" placeholder="Banco Pichincha" />
          </Field>
          <Field label="Cuenta bancaria">
            <Input name="bank_account_number" placeholder="Número de cuenta" />
          </Field>
        </div>
        <Field label="Observaciones HR">
          <textarea
            name="hr_observations"
            rows={4}
            className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            placeholder="Notas internas visibles solo para owner/admin/RR.HH."
          />
        </Field>
      </FormSection>

      <FormSection
        icon={<KeyRound className="h-4 w-4" />}
        title="Acceso al sistema"
        description="Creación de identidad real en Supabase Auth e invitación por email."
      >
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Email institucional">
            <Input name="email" type="email" required placeholder="ana@almeller.com" />
          </Field>
          <Field label="Rol de acceso">
            <select name="role" required defaultValue="employee" className={selectClass}>
              {roleOptions.map((role) => (
                <option key={role.value} value={role.value}>
                  {role.label}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div className="rounded-lg border border-blue-100 bg-blue-50 p-4 text-sm text-blue-800">
          Se enviará una invitación real de Supabase Auth al email institucional. Si el usuario ya existe,
          se reutiliza su identidad y se crea su membresía en esta organización.
        </div>
      </FormSection>

      {state.error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {state.error}
        </div>
      )}

      {state.ok && (
        <div className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-medium">Colaborador creado correctamente.</p>
            <p className="mt-1">
              {state.invitationSent ? "Invitación enviada por email." : "Usuario Auth existente reutilizado."}
              {" "}Redirigiendo al expediente completo.
            </p>
          </div>
        </div>
      )}

      <div className="flex justify-end">
        <Button type="submit" disabled={pending || state.ok}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
          Crear colaborador
        </Button>
      </div>
    </form>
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

function FormSection({
  icon,
  title,
  description,
  children,
}: {
  icon: ReactNode
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <section className="space-y-4 rounded-lg border border-slate-200 bg-slate-50/50 p-4">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[color:var(--brand-gold-soft)] text-[color:var(--brand-navy)]">
          {icon}
        </span>
        <div>
          <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
          <p className="mt-1 text-sm text-slate-500">{description}</p>
        </div>
      </div>
      {children}
    </section>
  )
}

function employeeName(employee: EmployeeWithManager): string {
  return (
    `${employee.profile.first_name ?? ""} ${employee.profile.last_name ?? ""}`.trim() ||
    employee.profile.email
  )
}
