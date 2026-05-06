import { Card, CardContent } from "@/components/ui/card"

export default function CalendarLoading() {
  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="h-10 w-56 animate-pulse rounded-lg bg-slate-200" />
      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="h-[720px] animate-pulse rounded-lg bg-slate-100" />
        <div className="space-y-6">
          {Array.from({ length: 2 }).map((_, index) => (
            <Card key={index} className="border-slate-200 shadow-sm">
              <CardContent className="p-5">
                <div className="h-56 animate-pulse rounded-lg bg-slate-100" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}
