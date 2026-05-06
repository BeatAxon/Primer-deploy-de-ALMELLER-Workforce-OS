import { Sidebar } from "@/components/layout/Sidebar"
import { Topbar } from "@/components/layout/Topbar"
import { MobileNav } from "@/components/layout/MobileNav"
import { requireSession } from "@/lib/auth/session"
import { redirect } from "next/navigation"

export const dynamic = "force-dynamic"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await requireSession()
  if (!session.organizationId && !session.isPlatformSuperAdmin) {
    redirect("/login?error=no-membership")
  }

  return (
    <div className="flex min-h-screen bg-[radial-gradient(circle_at_top,_rgba(201,166,70,0.08),_transparent_30%),linear-gradient(180deg,#f8fafc_0%,#eef2f7_100%)] text-slate-900">
      <Sidebar role={session.role} isPlatformSuperAdmin={session.isPlatformSuperAdmin} />
      <div className="flex min-h-screen flex-1 flex-col">
        <Topbar session={session} />
        <main className="flex-1 px-4 pb-24 pt-5 md:px-8 md:pb-8 md:pt-7 lg:pb-7">
          <div className="mx-auto w-full max-w-[1500px] space-y-6">{children}</div>
        </main>
        <MobileNav role={session.role} />
      </div>
    </div>
  )
}
