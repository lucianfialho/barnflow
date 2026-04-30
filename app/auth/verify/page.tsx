'use client'

import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'

function VerifyContent() {
  const [status, setStatus] = useState<'loading' | 'error'>('loading')
  const [message, setMessage] = useState('')
  const router = useRouter()
  const searchParams = useSearchParams()
  const invite = searchParams.get('invite')
  const next = searchParams.get('next') ?? '/dashboard'

  useEffect(() => {
    if (!invite) {
      router.replace(next)
      return
    }

    async function acceptInvite() {
      const res = await fetch('/api/invite/accept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: invite }),
      })

      if (res.ok) {
        router.replace(next)
      } else {
        const data = await res.json().catch(() => ({}))
        setMessage((data as { error?: string }).error ?? 'Invalid or expired invite')
        setStatus('error')
      }
    }

    acceptInvite()
  }, [invite, next, router])

  if (status === 'error') {
    return (
      <div className="w-full max-w-sm text-center space-y-4">
        <h1 className="text-xl font-semibold text-red-400">Invite error</h1>
        <p className="text-slate-400">{message}</p>
        <a href="/auth/login" className="text-sm text-slate-300 underline">
          Back to login
        </a>
      </div>
    )
  }

  return <p className="text-slate-400">Joining stable…</p>
}

export default function VerifyPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-6 bg-slate-950 text-white">
      <Suspense fallback={<p className="text-slate-400">Loading…</p>}>
        <VerifyContent />
      </Suspense>
    </main>
  )
}
