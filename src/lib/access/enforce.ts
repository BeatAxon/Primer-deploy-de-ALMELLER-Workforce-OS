import "server-only"

import { requireMembership, type Session } from "@/lib/auth/session"
import { createClient } from "@/lib/supabase/server"
import type { PermissionKey } from "@/lib/supabase/database.types"

export async function hasPermission(
  session: Session & { role: NonNullable<Session["role"]>; organizationId: string },
  permissionKey: PermissionKey
) {
  const supabase = await createClient()
  const [roleRes, overrideRes] = await Promise.all([
    supabase
      .from("role_permissions")
      .select("allowed")
      .eq("organization_id", session.organizationId)
      .eq("role", session.role)
      .eq("permission_key", permissionKey)
      .maybeSingle(),
    supabase
      .from("user_permission_overrides")
      .select("allowed")
      .eq("organization_id", session.organizationId)
      .eq("profile_id", session.userId)
      .eq("permission_key", permissionKey)
      .maybeSingle(),
  ])

  if (overrideRes.data) return overrideRes.data.allowed
  if (roleRes.data) return roleRes.data.allowed
  return false
}

export async function requirePermission(permissionKey: PermissionKey) {
  const session = await requireMembership()
  const allowed = await hasPermission(session, permissionKey)
  if (!allowed) {
    throw new Error(`No tienes permiso para ${permissionKey}.`)
  }
  return session
}

