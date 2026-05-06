import { Card, CardContent } from "@/components/ui/card"

export default function PayrollLoading() {
  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="h-10 w-64 animate-pulse rounded-lg bg-slate-200" />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Card key={index} className="border-slate-200 shadow-sm">
            <CardContent className="p-5">
              <div className="h-20 animate-pulse rounded-lg bg-slate-100" />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="h-96 animate-pulse rounded-lg bg-slate-100" />
    </div>
  )
}
