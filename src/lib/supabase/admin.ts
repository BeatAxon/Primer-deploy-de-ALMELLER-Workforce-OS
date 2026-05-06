import "server-only"
import { createClient } from "@supabase/supabase-js"
import type { Database } from "./database.types"

// Cliente Supabase con service_role — uso SERVER-ONLY.
// TEMPORAL: se usa mientras no existe flujo de auth (Fase 3). Bypassea RLS.
// Reemplazar por cliente con sesión de usuario en cuanto auth esté disponible.
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!url || !serviceRole) {
    throw new Error(
      "Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env.local"
    )
  }

  return createClient<Database>(url, serviceRole, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}
