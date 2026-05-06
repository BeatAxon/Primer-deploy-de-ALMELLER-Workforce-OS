"use server"

import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"

export type SignInState = { error: string | null }

export async function signIn(
  _prev: SignInState,
  formData: FormData
): Promise<SignInState> {
  const email = String(formData.get("email") ?? "").trim()
  const password = String(formData.get("password") ?? "")
  const nextRaw = String(formData.get("next") ?? "/overview") || "/overview"

  if (!email || !password) {
    return { error: "Email y contraseña son obligatorios." }
  }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error || !data.user) {
    return { error: mapAuthError(error?.message ?? "") }
  }

  // Verificar membresía activa antes de dejar pasar al dashboard.
  const { data: profile } = await supabase
    .from("profiles")
    .select("current_organization_id")
    .eq("id", data.user.id)
    .maybeSingle()

  if (!profile?.current_organization_id) {
    await supabase.auth.signOut()
    return {
      error:
        "Tu cuenta aún no está asignada a una organización. Contacta a tu administrador.",
    }
  }

  const { data: membership } = await supabase
    .from("organization_users")
    .select("role")
    .eq("profile_id", data.user.id)
    .eq("organization_id", profile.current_organization_id)
    .maybeSingle()

  if (!membership) {
    await supabase.auth.signOut()
    return {
      error:
        "Tu cuenta aún no está asignada a una organización. Contacta a tu administrador.",
    }
  }

  revalidatePath("/", "layout")

  const safeNext =
    nextRaw.startsWith("/") && !nextRaw.startsWith("//") ? nextRaw : "/overview"
  redirect(safeNext)
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  revalidatePath("/", "layout")
  redirect("/login")
}

function mapAuthError(msg: string): string {
  if (!msg) return "No se pudo iniciar sesión. Intenta de nuevo."
  if (/invalid login credentials/i.test(msg)) return "Email o contraseña incorrectos."
  if (/email not confirmed/i.test(msg)) return "El correo aún no ha sido confirmado."
  if (/too many requests/i.test(msg)) return "Demasiados intentos. Espera unos minutos."
  return msg
}
