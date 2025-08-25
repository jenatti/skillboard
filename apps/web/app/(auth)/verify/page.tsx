'use client'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'

export default function VerifyPage() {
  const params = useSearchParams()
  const token = params.get('token') || ''
  const [status, setStatus] = useState<'idle'|'ok'|'err'>('idle')

  useEffect(() => {
    ;(async () => {
      try {
        const res = await fetch('/api/auth/verify?token=' + encodeURIComponent(token), { credentials: 'include' })
        setStatus(res.ok ? 'ok' : 'err')
      } catch { setStatus('err') }
    })()
  }, [token])

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-neutral-950 p-4">
      <div className="w-full max-w-sm bg-white dark:bg-neutral-900 text-gray-900 dark:text-white shadow rounded p-6 space-y-4">
        <h1 className="text-xl font-semibold">Verify email</h1>
        {status === 'idle' && <p>Verifying…</p>}
        {status === 'ok' && <p>Email verified. You can now <a className="underline" href="/login">login</a>.</p>}
        {status === 'err' && <p>Verification failed or expired.</p>}
      </div>
    </div>
  )
}


