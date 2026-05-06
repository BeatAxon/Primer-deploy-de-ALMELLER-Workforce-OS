import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { buttonVariants } from "@/components/ui/button"
import { getSettingsData } from "@/lib/settings/queries"
import { EmployeeDetailsForm, OrganizationForm, ProfileForm } from "./_components/SettingsForms"
import Link from "next/link"

export const dynamic = "force-dynamic"

export default async function SettingsPage() {
  const { profile, employeeDetails, organization, canEditOrganization } = await getSettingsData()

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">Ajustes</h2>
            <p className="text-slate-500">
              Perfil, expediente personal y configuración del workspace activo.
            </p>
          </div>
          <Link href="/settings/access" className={buttonVariants({ variant: "outline" })}>
            Gobierno de acceso
          </Link>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg text-slate-900">Mi perfil</CardTitle>
            <CardDescription>Datos globales vinculados a auth.users.</CardDescription>
          </CardHeader>
          <CardContent>
            <ProfileForm profile={profile} />
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg text-slate-900">Mi expediente</CardTitle>
            <CardDescription>Datos personales y de emergencia dentro de la organización activa.</CardDescription>
          </CardHeader>
          <CardContent>
            <EmployeeDetailsForm details={employeeDetails} />
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg text-slate-900">Organización</CardTitle>
            <CardDescription>Configuración básica del workspace activo.</CardDescription>
          </CardHeader>
          <CardContent>
            <OrganizationForm organization={organization} canEdit={canEditOrganization} />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
