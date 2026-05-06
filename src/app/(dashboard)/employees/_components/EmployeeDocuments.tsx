"use client"

import Link from "next/link"
import { useActionState } from "react"
import type { ReactNode } from "react"
import { AlertCircle, CheckCircle2, Download, FileText, Loader2, Trash2, Upload } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  documentTypeLabel,
  type EmployeeDocument,
} from "@/lib/employee-documents/types"
import {
  deleteEmployeeDocument,
  uploadEmployeeDocument,
  type EmployeeDocumentActionState,
} from "../documents/actions"

const initialState: EmployeeDocumentActionState = { ok: false, error: null }

const selectClass =
  "h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-700 " +
  "focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"

export function EmployeeDocuments({
  profileId,
  documents,
  canManage,
  canView,
}: {
  profileId: string
  documents: EmployeeDocument[]
  canManage: boolean
  canView: boolean
}) {
  const [state, action, pending] = useActionState(uploadEmployeeDocument, initialState)

  if (!canView) {
    return (
      <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
        Los documentos laborales son visibles solo para RR.HH. o para el propio empleado.
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {canManage && (
        <form action={action} className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
          <input type="hidden" name="profile_id" value={profileId} />
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <Field label="Tipo">
              <select name="document_type" className={selectClass} defaultValue="employment_contract" disabled={pending}>
                <option value="employment_contract">Contrato laboral</option>
                <option value="addendum">Adenda</option>
                <option value="annex">Anexo</option>
                <option value="personal_document">Documento personal</option>
                <option value="certificate">Certificado</option>
                <option value="hr_file">Archivo HR</option>
                <option value="other">Otro</option>
              </select>
            </Field>
            <Field label="Nombre">
              <Input name="name" required placeholder="Contrato indefinido firmado" disabled={pending} />
            </Field>
            <Field label="Fecha">
              <Input name="document_date" type="date" defaultValue={new Date().toISOString().slice(0, 10)} disabled={pending} />
            </Field>
            <Field label="Archivo">
              <Input name="file" type="file" required disabled={pending} />
            </Field>
            <Field label="Vigente desde">
              <Input name="valid_from" type="date" disabled={pending} />
            </Field>
            <Field label="Vigente hasta">
              <Input name="valid_until" type="date" disabled={pending} />
            </Field>
            <div className="space-y-1.5 md:col-span-2">
              <Label className="text-xs font-medium uppercase tracking-[0.14em] text-slate-500">Notas</Label>
              <Input name="notes" placeholder="Contexto interno del documento" disabled={pending} />
            </div>
          </div>

          {state.error && (
            <div className="mt-3 flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{state.error}</span>
            </div>
          )}
          {state.ok && (
            <div className="mt-3 flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>Documento cargado en Supabase Storage.</span>
            </div>
          )}

          <div className="mt-4 flex justify-end">
            <Button type="submit" disabled={pending}>
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              Subir documento
            </Button>
          </div>
        </form>
      )}

      {documents.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-200 bg-white px-4 py-10 text-center">
          <FileText className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-3 text-sm font-medium text-slate-900">Sin documentos cargados</p>
          <p className="mt-1 text-sm text-slate-500">
            Carga contratos, adendas, certificados o anexos para completar el expediente.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="grid grid-cols-[1.2fr_0.8fr_0.8fr_auto] gap-3 border-b border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <span>Documento</span>
            <span>Fecha</span>
            <span>Vigencia</span>
            <span>Acciones</span>
          </div>
          <div className="divide-y divide-slate-100">
            {documents.map((document) => (
              <div key={document.id} className="grid grid-cols-[1.2fr_0.8fr_0.8fr_auto] gap-3 px-4 py-3 text-sm">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate font-medium text-slate-900">{document.name}</p>
                    <Badge className="bg-slate-100 text-slate-700 hover:bg-slate-100">
                      {documentTypeLabel[document.document_type]}
                    </Badge>
                  </div>
                  <p className="mt-1 truncate text-xs text-slate-500">{document.file_name} · {formatSize(document.file_size)}</p>
                  {document.notes && <p className="mt-1 line-clamp-1 text-xs text-slate-500">{document.notes}</p>}
                </div>
                <div className="text-slate-600">{formatDate(document.document_date)}</div>
                <div className="text-slate-600">{formatValidity(document.valid_from, document.valid_until)}</div>
                <div className="flex items-start justify-end gap-2">
                  <Link
                    href={`/employees/documents/${document.id}/download`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50"
                    title="Descargar"
                  >
                    <Download className="h-4 w-4" />
                  </Link>
                  {canManage && (
                    <form action={deleteEmployeeDocument}>
                      <input type="hidden" name="document_id" value={document.id} />
                      <input type="hidden" name="profile_id" value={profileId} />
                      <input type="hidden" name="storage_path" value={document.storage_path} />
                      <button
                        type="submit"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-red-200 text-red-600 hover:bg-red-50"
                        title="Eliminar"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </form>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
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

function formatDate(date: string | null) {
  if (!date) return "—"
  return new Date(`${date}T00:00:00`).toLocaleDateString("es-EC", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })
}

function formatValidity(from: string | null, until: string | null) {
  if (!from && !until) return "Sin vigencia"
  return `${formatDate(from)} - ${formatDate(until)}`
}

function formatSize(bytes: number | null) {
  if (!bytes) return "sin tamaño"
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
