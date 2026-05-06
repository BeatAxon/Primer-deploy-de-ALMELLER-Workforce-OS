"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import { requirePlatformSuperAdmin } from "@/lib/auth/session"
import { createAdminClient } from "@/lib/supabase/admin"
import type { EmploymentStatus, OrgRole } from "@/lib/supabase/database.types"

export type PlatformActionState = { ok: boolean; error: string | null }

const adminRoles: OrgRole[] = ["owner", "admin", "hr_manager"]

export async function switchOrganization(formData: FormData) {
  const session = await requirePlatformSuperAdmin()
  const organizationId = String(formData.get("organization_id") ?? "")
  if (!organizationId) return

  const admin = createAdminClient()
  const { data: access } = await admin
    .from("platform_organization_access")
    .select("organization_id")
    .eq("profile_id", session.userId)
    .eq("organization_id", organizationId)
    .maybeSingle()

  if (!access) return

  await admin
    .from("profiles")
    .update({ current_organization_id: organizationId })
    .eq("id", session.userId)

  await admin.from("audit_logs").insert({
    organization_id: organizationId,
    actor_id: session.userId,
    action: "platform.organization_switched",
    target_table: "organizations",
    target_id: organizationId,
    metadata: {},
  })

  revalidatePath("/", "layout")
  redirect("/overview")
}

export async function updateTenantAdmin(
  _prev: PlatformActionState,
  formData: FormData
): Promise<PlatformActionState> {
  const session = await requirePlatformSuperAdmin()
  const organizationId = String(formData.get("organization_id") ?? "")
  const profileId = String(formData.get("profile_id") ?? "")
  const role = String(formData.get("role") ?? "") as OrgRole
  const employmentStatus = String(formData.get("employment_status") ?? "active") as EmploymentStatus

  if (!organizationId || !profileId) return { ok: false, error: "Usuario u organización inválida." }
  if (!adminRoles.includes(role)) return { ok: false, error: "El control global solo edita owner/admin/RR.HH." }
  if (!["active", "suspended"].includes(employmentStatus)) {
    return { ok: false, error: "Estado inválido." }
  }

  const admin = createAdminClient()
  const { data: access } = await admin
    .from("platform_organization_access")
    .select("organization_id")
    .eq("profile_id", session.userId)
    .eq("organization_id", organizationId)
    .eq("access_level", "admin")
    .maybeSingle()
  if (!access) return { ok: false, error: "No tienes acceso administrativo a esa empresa." }

  const { error } = await admin
    .from("organization_users")
    .update({ role, employment_status: employmentStatus })
    .eq("organization_id", organizationId)
    .eq("profile_id", profileId)

  if (error) return { ok: false, error: error.message }

  await admin.from("audit_logs").insert({
    organization_id: organizationId,
    actor_id: session.userId,
    action: "platform.tenant_admin_updated",
    target_table: "organization_users",
    target_id: profileId,
    metadata: { role, employment_status: employmentStatus },
  })

  revalidatePath("/platform")
  return { ok: true, error: null }
}
