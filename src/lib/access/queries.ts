import "server-only"

import { requireMembership, requirePlatformSuperAdmin } from "@/lib/auth/session"
import { createAdminClient } from "@/lib/supabase/admin"
import { createClient } from "@/lib/supabase/server"
import type { AccessScope, OrgRole, PermissionKey } from "@/lib/supabase/database.types"
import { permissionCatalog } from "./types"

export type AccessUser = {
  profile_id: string
  email: string
  first_name: string | null
  last_name: string | null
  role: OrgRole
  access_scope: AccessScope
  department: string | null
  manager_name: string | null
  overrides: Array<{ permission_key: PermissionKey; allowed: boolean; reason: string | null }>
}

export type AccessAuditLog = {
  id: string
  organization_id: string | null
  actor_id: string | null
  action: string
  target_table: string | null
  target_id: string | null
  metadata: unknown
  created_at: string
}

export async function getAccessConsoleData() {
  const session = await requireMembership()
  if (!["owner", "admin", "hr_manager"].includes(session.role)) {
    throw new Error("Tu rol no puede administrar accesos.")
  }

  const supabase = await createClient()
  const [usersRes, overridesRes, rolePermsRes, modulesRes, auditRes, departmentsRes] = await Promise.all([
    supabase
      .from("organization_users")
      .select(`
        profile_id,
        manager_id,
        role,
        access_scope,
        department:departments(name),
        profile:profiles!organization_users_profile_id_fkey(email, first_name, last_name)
      `)
      .eq("organization_id", session.organizationId)
      .order("role"),
    supabase
      .from("user_permission_overrides")
      .select("profile_id, permission_key, allowed, reason")
      .eq("organization_id", session.organizationId),
    supabase
      .from("role_permissions")
      .select("role, permission_key, allowed")
      .eq("organization_id", session.organizationId),
    supabase
      .from("organization_modules")
      .select("module_key, enabled")
      .eq("organization_id", session.organizationId),
    supabase
      .from("audit_logs")
      .select("id, organization_id, actor_id, action, target_table, target_id, metadata, created_at")
      .eq("organization_id", session.organizationId)
      .order("created_at", { ascending: false })
      .limit(12),
    supabase
      .from("departments")
      .select("id, name")
      .eq("organization_id", session.organizationId)
      .order("name"),
  ])

  for (const result of [usersRes, overridesRes, rolePermsRes, modulesRes, auditRes, departmentsRes]) {
    if (result.error) throw new Error(result.error.message)
  }

  const overridesByUser = new Map<string, AccessUser["overrides"]>()
  for (const override of overridesRes.data ?? []) {
    const list = overridesByUser.get(override.profile_id) ?? []
    list.push({
      permission_key: override.permission_key as PermissionKey,
      allowed: override.allowed,
      reason: override.reason,
    })
    overridesByUser.set(override.profile_id, list)
  }

  const rawUsers = usersRes.data ?? []
  const profileNameById = new Map(
    rawUsers.map((row) => {
      const profile = Array.isArray(row.profile) ? row.profile[0] : row.profile
      return [
        row.profile_id,
        `${profile?.first_name ?? ""} ${profile?.last_name ?? ""}`.trim() || profile?.email || null,
      ] as const
    })
  )

  return {
    session,
    permissionCatalog,
    users: rawUsers.map((row): AccessUser => {
      const profile = Array.isArray(row.profile) ? row.profile[0] : row.profile
      const department = Array.isArray(row.department) ? row.department[0] : row.department
      return {
        profile_id: row.profile_id,
        email: profile?.email ?? "",
        first_name: profile?.first_name ?? null,
        last_name: profile?.last_name ?? null,
        role: row.role as OrgRole,
        access_scope: row.access_scope as AccessScope,
        department: department?.name ?? null,
        manager_name: row.manager_id ? profileNameById.get(row.manager_id) ?? null : null,
        overrides: overridesByUser.get(row.profile_id) ?? [],
      }
    }),
    rolePermissions: rolePermsRes.data ?? [],
    modules: modulesRes.data ?? [],
    auditLogs: (auditRes.data ?? []) as AccessAuditLog[],
    departments: departmentsRes.data ?? [],
  }
}

export async function getPlatformDashboardData() {
  const session = await requirePlatformSuperAdmin()
  const admin = createAdminClient()

  const [orgsRes, accessRes, usersRes, auditRes] = await Promise.all([
    admin
      .from("organizations")
      .select("id, name, slug, domain, plan, created_at")
      .order("name"),
    admin
      .from("platform_organization_access")
      .select("organization_id, access_level")
      .eq("profile_id", session.userId),
    admin
      .from("organization_users")
      .select("organization_id, profile_id, role, access_scope, employment_status, profile:profiles(email, first_name, last_name)")
      .in("role", ["owner", "admin", "hr_manager"])
      .order("role"),
    admin
      .from("audit_logs")
      .select("id, organization_id, actor_id, action, target_table, target_id, metadata, created_at")
      .order("created_at", { ascending: false })
      .limit(20),
  ])

  for (const result of [orgsRes, accessRes, usersRes, auditRes]) {
    if (result.error) throw new Error(result.error.message)
  }

  const allowedOrgIds = new Set((accessRes.data ?? []).map((row) => row.organization_id))
  const organizations = (orgsRes.data ?? []).filter((org) => allowedOrgIds.has(org.id))

  return {
    session,
    organizations,
    access: accessRes.data ?? [],
    tenantAdmins: (usersRes.data ?? []).filter((user) => allowedOrgIds.has(user.organization_id)),
    auditLogs: (auditRes.data ?? []).filter((log) => log.organization_id && allowedOrgIds.has(log.organization_id)) as AccessAuditLog[],
  }
}
