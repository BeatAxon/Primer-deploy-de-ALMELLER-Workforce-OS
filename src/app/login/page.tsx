import { Suspense } from "react"
import { BrandLogo } from "@/components/brand/BrandLogo"
import { LoginForm } from "./LoginForm"

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-navy px-4 py-8 sm:py-10">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(201,166,70,0.18),transparent_48%)] pointer-events-none" />

      <div className="relative w-full max-w-md">
        <div className="mb-6 flex justify-center sm:mb-8">
          <div className="rounded-2xl border border-white/10 bg-white px-4 py-3 shadow-2xl shadow-black/20 sm:px-5 sm:py-4">
            <BrandLogo className="w-36 sm:w-44" priority />
          </div>
        </div>

        <div className="rounded-2xl bg-white p-5 shadow-2xl ring-1 ring-brand-gold/20 sm:p-8">
          <div className="mb-6 space-y-1">
            <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-gold">Workforce OS</div>
            <h2 className="text-xl font-semibold tracking-tight text-brand-navy">
              Iniciar sesión
            </h2>
            <p className="text-sm text-slate-500">
              Accede a tu Workforce OS con tu cuenta corporativa.
            </p>
          </div>

          <Suspense fallback={null}>
            <LoginForm />
          </Suspense>
        </div>

        <p className="text-center text-xs text-slate-400 mt-6">
          © {new Date().getFullYear()} ALMELLER · Enterprise Workforce OS
        </p>
      </div>
    </div>
  )
}
