export default function MeetingsLoading() {
  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <div className="h-8 w-40 animate-pulse rounded bg-slate-200" />
      <div className="grid gap-6 xl:grid-cols-2">
        <div className="h-96 animate-pulse rounded-lg bg-slate-100" />
        <div className="h-96 animate-pulse rounded-lg bg-slate-100" />
      </div>
    </div>
  )
}
