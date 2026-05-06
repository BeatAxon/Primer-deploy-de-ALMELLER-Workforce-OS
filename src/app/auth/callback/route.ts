import { NextResponse, type NextRequest } from "next/server"
import { createClient } from "@/lib/supabase/server"

// Callback para flujos futuros que devuelvan ?code= (OAuth, magic link,
// password recovery, email confirm). Para email+password puro no se usa,
// pero lo dejamos en su lugar para no bloquear integraciones futuras.
export async function GET(request: NextRequest) {
  const url = new URL(request.url)
  const code = url.searchParams.get("code")
  const next = url.searchParams.get("next") ?? "/overview"

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      const safe = next.startsWith("/") && !next.startsWith("//") ? next : "/overview"
      return NextResponse.redirect(new URL(safe, url.origin))
    }
  }

  return NextResponse.redirect(new URL("/login?error=session-expired", url.origin))
}
