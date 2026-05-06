import Link from "next/link"
import { ChevronRight, Users } from "lucide-react"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { EmployeeWithManager } from "@/lib/employees/queries"
import { RoleBadge, StatusDot, formatDate, initials } from "./shared"

export function EmployeesTable({ rows }: { rows: EmployeeWithManager[] }) {
  if (rows.length === 0) return <EmptyState />

  return (
    <div>
      <Table>
        <TableHeader className="bg-slate-50">
          <TableRow className="hover:bg-transparent">
            <TableHead>Empleado</TableHead>
            <TableHead>Rol</TableHead>
            <TableHead>Cargo / Departamento</TableHead>
            <TableHead>Manager</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead className="text-right">Ingreso</TableHead>
            <TableHead className="w-8" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r) => {
            const name =
              `${r.profile.first_name ?? ""} ${r.profile.last_name ?? ""}`.trim() ||
              r.profile.email
            const managerName = r.manager
              ? `${r.manager.first_name ?? ""} ${r.manager.last_name ?? ""}`.trim() || "—"
              : "—"
            return (
              <TableRow
                key={r.profile_id}
                className="cursor-pointer"
              >
                <TableCell>
                  <Link
                    href={`/employees/${r.profile_id}`}
                    className="flex items-center gap-3"
                  >
                    <Avatar className="h-9 w-9 border border-brand-gold/30">
                      <AvatarFallback className="bg-brand-gold-soft text-xs font-semibold text-brand-navy">
                        {initials(r.profile.first_name, r.profile.last_name, r.profile.email)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{name}</p>
                      <p className="text-xs text-slate-500 truncate">{r.profile.email}</p>
                    </div>
                  </Link>
                </TableCell>
                <TableCell><RoleBadge role={r.role} /></TableCell>
                <TableCell>
                  <div className="text-sm text-slate-900">{r.job_title ?? "—"}</div>
                  <div className="text-xs text-slate-500">
                    {r.department?.name ?? "Sin departamento"}
                  </div>
                </TableCell>
                <TableCell className="text-sm text-slate-700">{managerName}</TableCell>
                <TableCell><StatusDot status={r.employment_status} /></TableCell>
                <TableCell className="text-right text-sm text-slate-600">
                  {formatDate(r.hire_date)}
                </TableCell>
                <TableCell className="text-right">
                  <Link
                    href={`/employees/${r.profile_id}`}
                    className="text-slate-400 hover:text-slate-700"
                    aria-label="Ver perfil"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 py-16 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-brand-gold-soft ring-1 ring-brand-gold/20">
        <Users className="h-7 w-7 text-brand-navy" />
      </div>
      <div className="space-y-1">
        <h3 className="text-lg font-semibold text-slate-900">No hay resultados</h3>
        <p className="max-w-md text-sm text-slate-500">
          No encontramos colaboradores con esta combinación. Limpia filtros o revisa el directorio completo del tenant.
        </p>
      </div>
    </div>
  )
}
