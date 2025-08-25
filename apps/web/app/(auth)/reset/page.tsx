'use client'
import { useSearchParams, useRouter } from 'next/navigation'
import { useState } from 'react'

export default function ResetPage() {
  const params = useSearchParams()
  const router = useRouter()
  const token = params.get('token') || ''
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    try {
      const res = await fetch('/api/auth/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword: password })
      })
      if (!res.ok) throw new Error('Reset failed')
      setSuccess(true)
      setTimeout(() => router.replace('/login'), 1000)
    } catch (err: any) {
      setError(err.message || 'Error')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-neutral-950 p-4">
      <form onSubmit={onSubmit} className="w-full max-w-sm bg-white dark:bg-neutral-900 text-gray-900 dark:text-white shadow rounded p-6 space-y-4">
        <h1 className="text-xl font-semibold">Reset password</h1>
        {success ? <p>Password updated. Redirecting to login…</p> : (
          <>
            {error && <div className="text-red-600 text-sm">{error}</div>}
            <input className="w-full border border-gray-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 rounded px-3 py-2" placeholder="New password" type="password" value={password} onChange={e=>setPassword(e.target.value)} />
            <button className="w-full bg-black dark:bg-white text-white dark:text-black rounded py-2">Set new password</button>
          </>
        )}
      </form>
    </div>
  )
}


