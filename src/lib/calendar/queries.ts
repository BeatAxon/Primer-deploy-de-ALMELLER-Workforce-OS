import "server-only"

import { requireMembership, type OrgRole } from "@/lib/auth/session"
import { createClient } from "@/lib/supabase/server"
import type { CalendarEventType, TaskPriority, TaskStatus } from "@/lib/supabase/database.types"

export type CalendarItemType = "event" | "meeting" | "task"
export type CalendarFilterType = CalendarItemType | "all"

export type CalendarEventRow = {
  id: string
  organization_id: string
  title: string
  description: string | null
  event_type: CalendarEventType
  starts_at: string
  ends_at: string
  all_day: boolean
  location: string | null
  source_provider: "internal" | "google" | "microsoft" | null
  external_event_id: string | null
  created_by: string
  created_at: string
  updated_at: string
}

export type CalendarItem = {
  id: string
  type: CalendarItemType
  title: string
  description: string | null
  startsAt: string
  endsAt: string
  allDay: boolean
  dateKey: string
  metadata: {
    label: string
    priority?: TaskPriority
    status?: TaskStatus
    location?: string | null
    sourceId?: string
  }
}

export type CalendarMonth = {
  key: string
  startDate: string
  endDate: string
  gridStart: string
  gridEnd: string
  days: CalendarDay[]
}

export type CalendarDay = {
  date: string
  dayNumber: number
  inMonth: boolean
  isToday: boolean
}

export type CalendarDataset = {
  month: CalendarMonth
  items: CalendarItem[]
  itemsByDate: Record<string, CalendarItem[]>
  manualEvents: CalendarEventRow[]
  canManageEvents: boolean
  role: OrgRole
}

type MeetingRow = {
  id: string
  title: string
  description: string | null
  starts_at: string
  ends_at: string
  location: string | null
  provider: "internal" | "google" | "microsoft" | null
}

type TaskDeadlineRow = {
  id: string
  title: string
  description: string | null
  priority: TaskPriority
  status: TaskStatus
  due_date: string
}

export function canManageCalendar(role: OrgRole): boolean {
  return ["owner", "admin", "hr_manager", "manager"].includes(role)
}

export async function getCalendarDataset(input: {
  month?: string | null
  type?: CalendarFilterType | null
} = {}): Promise<CalendarDataset> {
  const session = await requireMembership()
  const supabase = await createClient()
  const month = buildCalendarMonth(input.month)
  const type = input.type ?? "all"

  const [eventsResult, meetingsResult, tasksResult] = await Promise.all([
    supabase
      .from("calendar_events")
      .select("*")
      .eq("organization_id", session.organizationId)
      .lt("starts_at", nextDateISO(month.gridEnd))
      .gte("ends_at", `${month.gridStart}T00:00:00.000Z`)
      .order("starts_at", { ascending: true })
      .returns<CalendarEventRow[]>(),
    supabase
      .from("meetings")
      .select("id, title, description, starts_at, ends_at, location, provider")
      .eq("organization_id", session.organizationId)
      .lt("starts_at", nextDateISO(month.gridEnd))
      .gte("ends_at", `${month.gridStart}T00:00:00.000Z`)
      .order("starts_at", { ascending: true })
      .returns<MeetingRow[]>(),
    supabase
      .from("tasks")
      .select("id, title, description, priority, status, due_date")
      .eq("organization_id", session.organizationId)
      .not("due_date", "is", null)
      .gte("due_date", month.gridStart)
      .lte("due_date", month.gridEnd)
      .order("due_date", { ascending: true })
      .returns<TaskDeadlineRow[]>(),
  ])

  if (eventsResult.error) throw new Error(eventsResult.error.message)
  if (meetingsResult.error) throw new Error(meetingsResult.error.message)
  if (tasksResult.error) throw new Error(tasksResult.error.message)

  const eventItems = (eventsResult.data ?? []).map(eventToItem)
  const meetingItems = (meetingsResult.data ?? []).map(meetingToItem)
  const taskItems = (tasksResult.data ?? [])
    .filter((task) => task.status !== "cancelled")
    .map(taskToItem)

  const allItems = [...eventItems, ...meetingItems, ...taskItems]
    .filter((item) => type === "all" || item.type === type)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))

  return {
    month,
    items: allItems,
    itemsByDate: groupByDate(allItems),
    manualEvents: eventsResult.data ?? [],
    canManageEvents: canManageCalendar(session.role),
    role: session.role,
  }
}

export function normalizeCalendarMonth(input?: string | null): string {
  if (input && /^\d{4}-\d{2}$/.test(input)) return input
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
}

function buildCalendarMonth(input?: string | null): CalendarMonth {
  const key = normalizeCalendarMonth(input)
  const [year, month] = key.split("-").map(Number)
  const first = new Date(Date.UTC(year, month - 1, 1))
  const last = new Date(Date.UTC(year, month, 0))
  const gridStart = new Date(first)
  gridStart.setUTCDate(first.getUTCDate() - ((first.getUTCDay() + 6) % 7))
  const gridEnd = new Date(last)
  gridEnd.setUTCDate(last.getUTCDate() + (6 - ((last.getUTCDay() + 6) % 7)))

  const today = new Date().toISOString().slice(0, 10)
  const days: CalendarDay[] = []
  for (const cursor = new Date(gridStart); cursor <= gridEnd; cursor.setUTCDate(cursor.getUTCDate() + 1)) {
    const date = cursor.toISOString().slice(0, 10)
    days.push({
      date,
      dayNumber: cursor.getUTCDate(),
      inMonth: cursor.getUTCMonth() === month - 1,
      isToday: date === today,
    })
  }

  return {
    key,
    startDate: first.toISOString().slice(0, 10),
    endDate: last.toISOString().slice(0, 10),
    gridStart: gridStart.toISOString().slice(0, 10),
    gridEnd: gridEnd.toISOString().slice(0, 10),
    days,
  }
}

function eventToItem(event: CalendarEventRow): CalendarItem {
  return {
    id: event.id,
    type: "event",
    title: event.title,
    description: event.description,
    startsAt: event.starts_at,
    endsAt: event.ends_at,
    allDay: event.all_day,
    dateKey: event.starts_at.slice(0, 10),
    metadata: {
      label: eventTypeLabel(event.event_type),
      location: event.location,
      sourceId: event.id,
    },
  }
}

function meetingToItem(meeting: MeetingRow): CalendarItem {
  return {
    id: meeting.id,
    type: "meeting",
    title: meeting.title,
    description: meeting.description,
    startsAt: meeting.starts_at,
    endsAt: meeting.ends_at,
    allDay: false,
    dateKey: meeting.starts_at.slice(0, 10),
    metadata: {
      label: "Reunión",
      location: meeting.location,
      sourceId: meeting.id,
    },
  }
}

function taskToItem(task: TaskDeadlineRow): CalendarItem {
  const startsAt = `${task.due_date}T17:00:00.000Z`
  return {
    id: task.id,
    type: "task",
    title: task.title,
    description: task.description,
    startsAt,
    endsAt: `${task.due_date}T18:00:00.000Z`,
    allDay: true,
    dateKey: task.due_date,
    metadata: {
      label: "Deadline",
      priority: task.priority,
      status: task.status,
      sourceId: task.id,
    },
  }
}

function groupByDate(items: CalendarItem[]): Record<string, CalendarItem[]> {
  const grouped: Record<string, CalendarItem[]> = {}
  for (const item of items) {
    grouped[item.dateKey] ??= []
    grouped[item.dateKey].push(item)
  }
  return grouped
}

function nextDateISO(date: string): string {
  const value = new Date(`${date}T00:00:00.000Z`)
  value.setUTCDate(value.getUTCDate() + 1)
  return value.toISOString()
}

function eventTypeLabel(type: CalendarEventType): string {
  const labels: Record<CalendarEventType, string> = {
    internal: "Evento",
    organization: "Organización",
    reminder: "Recordatorio",
    deadline: "Deadline",
    holiday: "Feriado",
  }
  return labels[type]
}
