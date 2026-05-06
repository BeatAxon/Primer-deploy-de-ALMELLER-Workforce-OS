import "server-only"

import { cache } from "react"
import { redirect } from "next/navigation"
import type { User } from "@supabase/supabase-js"

import { createClient } from "@/lib/supabase/server"

export type OrgRole = "owner" | "admin" | "hr_manager" | "manager" | "employee"
export type PlatformRole = "platform_super_admin"

export type Session = {
  userId: string
  email: string
  firstName: string | null
  lastName: string | null
  role: OrgRole | null
  organizationId: string | null
  platformRole: PlatformRole | null
  isPlatformSuperAdmin: boolean
}

// -----------------------------------------------------------------------------
// getSession — cacheado por request. No lanza. Null = no autenticado.
// -----------------------------------------------------------------------------
export const getSession = cache(async (): Promise<Session | null> => {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  // Defensivo: si el trigger handle_new_user no corrió, creamos el profile.
  await bootstrapProfile(user)

  const { data: profile } = await supabase
    .from("profiles")
    .select("first_name, last_name, email, current_organization_id")
    .eq("id", user.id)
    .maybeSingle()

  let role: OrgRole | null = null
  if (profile?.current_organization_id) {
    const { data: ou } = await supabase
      .from("organization_users")
      .select("role")
      .eq("profile_id", user.id)
      .eq("organization_id", profile.current_organization_id)
      .maybeSingle()
    role = (ou?.role as OrgRole | undefined) ?? null
  }

  const { data: platformUser } = await supabase
    .from("platform_users")
    .select("platform_role, status")
    .eq("profile_id", user.id)
    .maybeSingle()

  const platformRole =
    platformUser?.status === "active"
      ? (platformUser.platform_role as PlatformRole | undefined) ?? null
      : null

  return {
    userId: user.id,
    email: profile?.email ?? user.email ?? "",
    firstName: profile?.first_name ?? null,
    lastName: profile?.last_name ?? null,
    role,
    organizationId: profile?.current_organization_id ?? null,
    platformRole,
    isPlatformSuperAdmin: platformRole === "platform_super_admin",
  }
})

// -----------------------------------------------------------------------------
// requireSession — usuario autenticado o redirect a /login.
// -----------------------------------------------------------------------------
export async function requireSession(): Promise<Session> {
  const s = await getSession()
  if (!s) redirect("/login")
  return s
}

// -----------------------------------------------------------------------------
// requireMembership — usuario autenticado + miembro de una org activa.
// Si no tiene membresía, cierra sesión y redirige a /login con flash.
// -----------------------------------------------------------------------------
export async function requireMembership(): Promise<
  Session & { role: OrgRole; organizationId: string }
> {
  const s = await requireSession()
  if (!s.organizationId || !s.role) {
    const supabase = await createClient()
    await supabase.auth.signOut()
    redirect("/login?error=no-membership")
  }
  return s as Session & { role: OrgRole; organizationId: string }
}

export async function requirePlatformSuperAdmin(): Promise<
  Session & { platformRole: PlatformRole }
> {
  const s = await requireSession()
  if (!s.isPlatformSuperAdmin || !s.platformRole) {
    redirect("/overview")
  }
  return s as Session & { platformRole: PlatformRole }
}

// -----------------------------------------------------------------------------
// bootstrapProfile — asegura fila en public.profiles.
// El trigger SQL handle_new_user ya hace esto, pero lo repetimos como red de
// seguridad (idempotente vía upsert on conflict id).
// -----------------------------------------------------------------------------
async function bootstrapProfile(user: User): Promise<void> {
  const supabase = await createClient()
  const { data } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", user.id)
    .maybeSingle()
  if (data) return

  const meta = (user.user_metadata ?? {}) as {
    first_name?: string
    last_name?: string
    avatar_url?: string
  }

  await supabase.from("profiles").upsert(
    {
      id: user.id,
      email: user.email ?? "",
      first_name: meta.first_name ?? null,
      last_name: meta.last_name ?? null,
      avatar_url: meta.avatar_url ?? null,
    },
    { onConflict: "id" }
  )
}
