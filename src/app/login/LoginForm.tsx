"use client"

import { useActionState } from "react"
import { useSearchParams } from "next/navigation"
import { AlertCircle, Loader2 } from "lucide-react"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { signIn, type SignInState } from "./actions"

const initialState: SignInState = { error: null }

const flashMessages: Record<string, string> = {
  "no-membership":
    "Tu cuenta aún no está asignada a una organización. Contacta a tu administrador.",
  "session-expired": "Tu sesión expiró. Vuelve a iniciar sesión.",
}

export function LoginForm() {
  const searchParams = useSearchParams()
  const next = searchParams.get("next") ?? "/overview"
  const flashKey = searchParams.get("error")
  const flash = flashKey ? flashMessages[flashKey] ?? null : null

  const [state, formAction, pending] = useActionState(signIn, initialState)
  const errorMsg = state.error ?? flash

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="next" value={next} />

      <div className="space-y-1.5">
        <Label htmlFor="email" className="text-slate-700">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          placeholder="tu.correo@almeller.com"
          autoComplete="email"
          required
          disabled={pending}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="password" className="text-slate-700">Contraseña</Label>
        <Input
          id="password"
          name="password"
          type="password"
          placeholder="••••••••"
          autoComplete="current-password"
          required
          disabled={pending}
        />
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2 rounded-md bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <Button
        type="submit"
        disabled={pending}
        className="h-10 w-full bg-brand-navy text-white hover:bg-brand-navy-2"
      >
        {pending ? (
          <>
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            Verificando…
          </>
        ) : (
          "Entrar"
        )}
      </Button>
    </form>
  )
}
