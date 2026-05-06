export default function MessagesLoading() {
  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="h-8 w-48 animate-pulse rounded bg-slate-200" />
      <div className="grid min-h-[680px] gap-6 xl:grid-cols-[360px_1fr]">
        <div className="animate-pulse rounded-lg bg-slate-100" />
        <div className="animate-pulse rounded-lg bg-slate-100" />
      </div>
    </div>
  )
}
