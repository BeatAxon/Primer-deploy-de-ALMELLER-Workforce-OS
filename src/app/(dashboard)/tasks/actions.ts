"use server"

import { revalidatePath } from "next/cache"

import { requireMembership } from "@/lib/auth/session"
import { createClient } from "@/lib/supabase/server"
import {
  canCreateTasks,
  listAssignableUsers,
  type TaskPriority,
  type TaskStatus,
} from "@/lib/tasks/queries"

export type TaskActionState = {
  ok: boolean
  message: string
}

const priorities: TaskPriority[] = ["low", "medium", "high", "urgent"]
const statuses: TaskStatus[] = ["todo", "in_progress", "blocked", "done", "cancelled"]

export async function createTask(
  _previousState: TaskActionState,
  formData: FormData
): Promise<TaskActionState> {
  const session = await requireMembership()
  if (!canCreateTasks(session.role)) {
    return { ok: false, message: "Tu rol no puede crear tareas." }
  }

  const title = String(formData.get("title") ?? "").trim()
  const description = String(formData.get("description") ?? "").trim() || null
  const assignedTo = String(formData.get("assigned_to") ?? "")
  const priority = String(formData.get("priority") ?? "medium") as TaskPriority
  const dueDate = String(formData.get("due_date") ?? "").trim() || null

  if (!title || title.length < 3) return { ok: false, message: "El título debe tener al menos 3 caracteres." }
  if (!assignedTo) return { ok: false, message: "Selecciona una persona asignada." }
  if (!priorities.includes(priority)) return { ok: false, message: "Prioridad inválida." }

  const assignable = await listAssignableUsers()
  if (!assignable.some((user) => user.profile_id === assignedTo)) {
    return { ok: false, message: "No puedes asignar tareas a esa persona." }
  }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from("tasks")
    .insert({
      organization_id: session.organizationId,
      title,
      description,
      priority,
      status: "todo",
      assigned_to: assignedTo,
      assigned_by: session.userId,
      due_date: dueDate,
    })
    .select("id")
    .single<{ id: string }>()

  if (error) return { ok: false, message: error.message }

  await supabase.from("task_activity").insert({
    organization_id: session.organizationId,
    task_id: data.id,
    actor_id: session.userId,
    event_type: "created",
    metadata: { assigned_to: assignedTo, priority },
  })

  revalidatePath("/tasks")
  return { ok: true, message: "Tarea creada y asignada." }
}

export async function updateTaskStatus(formData: FormData): Promise<void> {
  const session = await requireMembership()
  const taskId = String(formData.get("task_id") ?? "")
  const status = String(formData.get("status") ?? "") as TaskStatus
  if (!taskId || !statuses.includes(status)) return

  const supabase = await createClient()
  const { data: existing, error: readError } = await supabase
    .from("tasks")
    .select("id, organization_id, status")
    .eq("id", taskId)
    .maybeSingle<{ id: string; organization_id: string; status: TaskStatus }>()

  if (readError || !existing) return

  const { error } = await supabase
    .from("tasks")
    .update({
      status,
      completed_at: status === "done" ? new Date().toISOString() : null,
    })
    .eq("id", taskId)
    .eq("organization_id", session.organizationId)

  if (error) return

  await supabase.from("task_activity").insert({
    organization_id: session.organizationId,
    task_id: taskId,
    actor_id: session.userId,
    event_type: "status_changed",
    metadata: { from: existing.status, to: status },
  })

  revalidatePath("/tasks")
}
