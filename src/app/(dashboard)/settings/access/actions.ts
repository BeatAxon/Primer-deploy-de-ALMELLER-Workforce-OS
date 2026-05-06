"use server"

import { revalidatePath } from "next/cache"

import { requireMembership } from "@/lib/auth/session"
import { createAdminClient } from "@/lib/supabase/admin"
import type { AccessScope, Json, OrgRole, PermissionKey } from "@/lib/supabase/database.types"
import { permissionCatalog } from "@/lib/access/types"

export type AccessActionState = { ok: boolean; error: string | null }

const scopes: AccessScope[] = ["company", "department", "team", "assigned", "self"]
const roles: OrgRole[] = ["owner", "admin", "hr_manager", "manager", "employee"]
const permissions = new Set<PermissionKey>(permissionCatalog.map((item) => item.key))

function canManageAccess(role: OrgRole) {
  return role === "owner" || role === "admin" || role === "hr_manager"
}

function canAssignRole(actorRole: OrgRole, targetRole: OrgRole) {
  if (actorRole === "owner") return true
  if (actorRole === "admin") return targetRole !== "owner"
  if (actorRole === "hr_manager") return targetRole === "manager" || targetRole === "employee"
  return false
}

export async function updateMemberAccess(
  _prev: AccessActionState,
  formData: FormData
): Promise<AccessActionState> {
  const session = await requireMembership()
  if (!canManageAccess(session.role)) {
    return { ok: false, error: "Tu rol no puede administrar accesos." }
  }

  const profileId = String(formData.get("profile_id") ?? "")
  const role = String(formData.get("role") ?? "") as OrgRole
  const accessScope = String(formData.get("access_scope") ?? "") as AccessScope

  if (!profileId) return { ok: false, error: "Usuario inválido." }
  if (!roles.includes(role)) return { ok: false, error: "Rol inválido." }
  if (!scopes.includes(accessScope)) return { ok: false, error: "Alcance inválido." }
  if (!canAssignRole(session.role, role)) {
    return { ok: false, error: "Tu rol no puede asignar ese nivel de acceso." }
  }

  const admin = createAdminClient()
  const { error } = await admin
    .from("organization_users")
    .update({ role, access_scope: accessScope })
    .eq("organization_id", session.organizationId)
    .eq("profile_id", profileId)

  if (error) return { ok: false, error: error.message }

  await writeAudit(admin, session.organizationId, session.userId, "access.member_updated", "organization_users", profileId, {
    role,
    access_scope: accessScope,
  })

  revalidatePath("/settings/access")
  revalidatePath("/platform")
  return { ok: true, error: null }
}

export async function setPermissionOverride(
  _prev: AccessActionState,
  formData: FormData
): Promise<AccessActionState> {
  const session = await requireMembership()
  if (!canManageAccess(session.role)) {
    return { ok: false, error: "Tu rol no puede administrar permisos." }
  }

  const profileId = String(formData.get("profile_id") ?? "")
  const permission = String(formData.get("permission_key") ?? "") as PermissionKey
  const mode = String(formData.get("mode") ?? "allow")
  const reason = String(formData.get("reason") ?? "").trim() || null

  if (!profileId) return { ok: false, error: "Usuario inválido." }
  if (!permissions.has(permission)) return { ok: false, error: "Permiso inválido." }
  if (!["allow", "deny", "clear"].includes(mode)) {
    return { ok: false, error: "Modo de permiso inválido." }
  }

  const admin = createAdminClient()
  if (mode === "clear") {
    const { error } = await admin
      .from("user_permission_overrides")
      .delete()
      .eq("organization_id", session.organizationId)
      .eq("profile_id", profileId)
      .eq("permission_key", permission)
    if (error) return { ok: false, error: error.message }
  } else {
    const { error } = await admin.from("user_permission_overrides").upsert(
      {
        organization_id: session.organizationId,
        profile_id: profileId,
        permission_key: permission,
        allowed: mode === "allow",
        reason,
        created_by: session.userId,
      },
      { onConflict: "organization_id,profile_id,permission_key" }
    )
    if (error) return { ok: false, error: error.message }
  }

  await writeAudit(admin, session.organizationId, session.userId, "access.permission_override_changed", "user_permission_overrides", profileId, {
    permission_key: permission,
    mode,
    reason,
  })

  revalidatePath("/settings/access")
  return { ok: true, error: null }
}

async function writeAudit(
  admin: ReturnType<typeof createAdminClient>,
  organizationId: string,
  actorId: string,
  action: string,
  targetTable: string,
  targetId: string,
  metadata: Json
) {
  await admin.from("audit_logs").insert({
    organization_id: organizationId,
    actor_id: actorId,
    action,
    target_table: targetTable,
    target_id: targetId,
    metadata,
  })
}
