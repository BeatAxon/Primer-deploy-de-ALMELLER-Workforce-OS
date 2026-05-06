import "server-only"

import { createClient } from "@/lib/supabase/server"
import { requireMembership, type OrgRole } from "@/lib/auth/session"

export type AnnouncementAudience = "all" | "department" | "managers" | "custom"
export type AnnouncementPriority = "normal" | "high" | "urgent"

export type Announcement = {
  id: string
  organization_id: string
  author_id: string
  title: string
  body: string
  audience: AnnouncementAudience
  department_id: string | null
  priority: AnnouncementPriority
  pinned: boolean
  published_at: string
  created_at: string
  author: { first_name: string | null; last_name: string | null; email: string } | null
  department: { id: string; name: string } | null
}

const PUBLISHER_ROLES: OrgRole[] = ["owner", "admin", "hr_manager", "manager"]
export function canPublish(role: OrgRole | null): boolean {
  return !!role && PUBLISHER_ROLES.includes(role)
}

const SELECT = `
  id, organization_id, author_id, title, body, audience, department_id,
  priority, pinned, published_at, created_at,
  author:profiles!announcements_author_id_fkey ( first_name, last_name, email ),
  department:departments!announcements_department_id_fkey ( id, name )
`

// -----------------------------------------------------------------------------
// listAnnouncements — feed visible para el usuario. RLS garantiza misma org.
// La visibilidad por audiencia se filtra en app:
//   all         → todos los miembros
//   managers    -> solo owner/admin/hr_manager/manager
//   department  -> autor/admin/hr_manager + quienes tienen esa department_id
//   custom      -> MVP: solo autor/admin/hr_manager (no implementamos destinatarios aún)
// -----------------------------------------------------------------------------
export async function listAnnouncements(): Promise<Announcement[]> {
  const session = await requireMembership()
  const supabase = await createClient()

  const { data, error } = await supabase
    .from("announcements")
    .select(SELECT)
    .order("pinned", { ascending: false })
    .order("published_at", { ascending: false })
    .returns<Announcement[]>()
  if (error) throw new Error(error.message)

  // Mi department_id para aplicar visibilidad "department".
  const { data: myMembership } = await supabase
    .from("organization_users")
    .select("department_id")
    .eq("profile_id", session.userId)
    .maybeSingle<{ department_id: string | null }>()

  const myDept = myMembership?.department_id ?? null
  const role = session.role
  const isAdminish = role === "owner" || role === "admin" || role === "hr_manager"
  const isManager = role === "manager" || isAdminish

  return (data ?? []).filter((a) => {
    if (a.author_id === session.userId || isAdminish) return true
    switch (a.audience) {
      case "all": return true
      case "managers": return isManager
      case "department": return !!myDept && a.department_id === myDept
      case "custom": return false
      default: return false
    }
  })
}
