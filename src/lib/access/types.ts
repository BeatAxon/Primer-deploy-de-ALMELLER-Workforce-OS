import type { AccessScope, OrgRole, PermissionKey } from "@/lib/supabase/database.types"

export type { AccessScope, OrgRole, PermissionKey }

export const permissionCatalog: Array<{
  key: PermissionKey
  module: string
  label: string
  description: string
}> = [
  { key: "employees.read", module: "Employees", label: "Ver empleados", description: "Consultar directorio y expedientes visibles." },
  { key: "employees.create", module: "Employees", label: "Crear empleados", description: "Registrar colaboradores e invitar usuarios." },
  { key: "employees.update", module: "Employees", label: "Editar empleados", description: "Actualizar datos laborales y personales permitidos." },
  { key: "employees.delete", module: "Employees", label: "Eliminar empleados", description: "Eliminar o desvincular colaboradores." },
  { key: "payroll.read", module: "Payroll", label: "Ver nómina", description: "Consultar nómina dentro del alcance operativo." },
  { key: "payroll.export", module: "Payroll", label: "Exportar nómina", description: "Descargar Excel/PDF de nómina." },
  { key: "attendance.read", module: "Attendance", label: "Ver asistencia propia", description: "Consultar asistencia personal." },
  { key: "attendance.team_read", module: "Attendance", label: "Ver asistencia de equipo", description: "Consultar asistencia agregada de equipo o área." },
  { key: "attendance.manage", module: "Attendance", label: "Gestionar asistencia", description: "Corregir o administrar marcaciones." },
  { key: "leave_requests.approve", module: "Leave", label: "Aprobar solicitudes", description: "Aprobar o rechazar vacaciones/permisos." },
  { key: "tasks.assign", module: "Tasks", label: "Asignar tareas", description: "Crear y asignar tareas a otros usuarios." },
  { key: "announcements.create", module: "Announcements", label: "Publicar comunicados", description: "Crear anuncios internos." },
  { key: "meetings.manage", module: "Meetings", label: "Gestionar reuniones", description: "Crear y editar reuniones internas." },
  { key: "activity.read", module: "Activity", label: "Ver actividad propia", description: "Consultar actividad no invasiva personal." },
  { key: "activity.team_read", module: "Activity", label: "Ver actividad agregada", description: "Consultar actividad agregada de equipo o área." },
  { key: "settings.manage", module: "Settings", label: "Administrar tenant", description: "Editar configuración y acceso del workspace." },
  { key: "documents.manage", module: "Documents", label: "Gestionar documentos", description: "Subir, eliminar o administrar documentos laborales." },
]

export const scopeLabels: Record<AccessScope, string> = {
  company: "Toda la empresa",
  department: "Solo departamento",
  team: "Solo equipo directo",
  assigned: "Personas asignadas",
  self: "Solo sí mismo",
}

export const roleLabels: Record<OrgRole, string> = {
  owner: "Owner",
  admin: "Admin",
  hr_manager: "RR.HH.",
  manager: "Manager",
  employee: "Empleado",
}

