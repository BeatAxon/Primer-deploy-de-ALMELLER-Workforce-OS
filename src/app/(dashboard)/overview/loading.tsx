import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default function OverviewLoading() {
  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="space-y-2">
        <div className="h-7 w-52 rounded bg-slate-200 animate-pulse" />
        <div className="h-4 w-80 rounded bg-slate-100 animate-pulse" />
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Card key={i} className="border-slate-200 shadow-sm">
            <CardContent className="py-4 space-y-2">
              <div className="h-3 w-24 rounded bg-slate-100 animate-pulse" />
              <div className="h-8 w-12 rounded bg-slate-200 animate-pulse" />
              <div className="h-3 w-28 rounded bg-slate-100 animate-pulse" />
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg text-slate-900">Cobertura por área</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-1.5">
                <div className="h-3 w-40 rounded bg-slate-100 animate-pulse" />
                <div className="h-2 w-full rounded-full bg-slate-100 animate-pulse" />
              </div>
            ))}
          </CardContent>
        </Card>
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg text-slate-900">Actividad de hoy</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="h-16 rounded-lg bg-slate-100 animate-pulse" />
              <div className="h-16 rounded-lg bg-slate-100 animate-pulse" />
            </div>
            <div className="h-3 rounded-full bg-slate-100 animate-pulse" />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
