export default function SettingsLoading() {
  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="h-8 w-32 animate-pulse rounded bg-slate-200" />
      <div className="grid gap-6 xl:grid-cols-2">
        <div className="h-80 animate-pulse rounded-lg bg-slate-100" />
        <div className="h-80 animate-pulse rounded-lg bg-slate-100" />
      </div>
    </div>
  )
}
