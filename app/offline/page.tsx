export default function OfflinePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 text-white p-6">
      <div className="text-center space-y-3">
        <h1 className="text-xl font-semibold">No connection</h1>
        <p className="text-slate-400 text-sm">
          BarnFlow needs a connection to sync. Data will update when you&apos;re back online.
        </p>
      </div>
    </main>
  )
}
