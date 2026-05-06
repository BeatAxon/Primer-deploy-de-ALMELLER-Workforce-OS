import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export default function EmployeesLoading() {
  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center gap-4">
        <div className="space-y-2">
          <div className="h-7 w-40 rounded bg-slate-200 animate-pulse" />
          <div className="h-4 w-64 rounded bg-slate-100 animate-pulse" />
        </div>
        <div className="h-6 w-24 rounded-full bg-slate-100 animate-pulse" />
      </div>

      <Card className="border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg text-slate-900">Miembros</CardTitle>
          <CardDescription>Cargando directorio…</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-3">
            <div className="h-9 flex-1 rounded-md bg-slate-100 animate-pulse" />
            <div className="h-9 w-36 rounded-md bg-slate-100 animate-pulse" />
            <div className="h-9 w-36 rounded-md bg-slate-100 animate-pulse" />
            <div className="h-9 w-36 rounded-md bg-slate-100 animate-pulse" />
          </div>
          <div className="rounded-lg border border-slate-200 overflow-hidden">
            <div className="h-10 bg-slate-50 border-b border-slate-200" />
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="flex items-center gap-4 px-4 py-3 border-b border-slate-100 last:border-b-0"
              >
                <div className="h-9 w-9 rounded-full bg-slate-100 animate-pulse" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-48 rounded bg-slate-100 animate-pulse" />
                  <div className="h-3 w-32 rounded bg-slate-100 animate-pulse" />
                </div>
                <div className="h-6 w-16 rounded-full bg-slate-100 animate-pulse" />
                <div className="h-4 w-40 rounded bg-slate-100 animate-pulse" />
                <div className="h-4 w-20 rounded bg-slate-100 animate-pulse" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
