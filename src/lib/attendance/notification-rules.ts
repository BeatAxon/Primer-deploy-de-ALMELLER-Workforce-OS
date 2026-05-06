export type AttendanceNotificationRule = {
  id: string
  channel: "in_app" | "email" | "digest"
  audience: "employee" | "manager" | "hr_manager"
  trigger: string
  description: string
}

export const attendanceNotificationSuggestions: AttendanceNotificationRule[] = [
  {
    id: "late-arrival-employee",
    channel: "in_app",
    audience: "employee",
    trigger: "Cuando el check-in supera la tolerancia definida por horario",
    description: "Notificación privada con registro de tardanza y enlace al detalle del día.",
  },
  {
    id: "missing-checkout-manager",
    channel: "email",
    audience: "manager",
    trigger: "Cuando un integrante termina la jornada sin check-out al cierre programado",
    description: "Resumen ligero con persona, área, última actividad y enlace a corrección manual.",
  },
  {
    id: "daily-hr-digest",
    channel: "digest",
    audience: "hr_manager",
    trigger: "Al cierre del día hábil",
    description: "Digest con ausencias, tardanzas, permisos y marcaciones incompletas por área.",
  },
]
