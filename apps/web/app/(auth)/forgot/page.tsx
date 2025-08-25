'use client'
import { useState } from 'react'

export default function ForgotPage() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    try {
      const res = await fetch('/api/auth/request-reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      })
      if (!res.ok) throw new Error('Failed')
      setSent(true)
    } catch (err: any) {
      setSent(true) // still show generic success
      if (err?.message) setError(err.message)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-neutral-950 p-4">
      <form onSubmit={onSubmit} className="w-full max-w-sm bg-white dark:bg-neutral-900 text-gray-900 dark:text-white shadow rounded p-6 space-y-4">
        <h1 className="text-xl font-semibold">Forgot password</h1>
        {sent ? (
          <p>If the email exists, you’ll get a reset link shortly.</p>
        ) : (
          <>
            {error && <div className="text-red-600 text-sm">{error}</div>}
            <input className="w-full border border-gray-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 rounded px-3 py-2" placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} />
            <button className="w-full bg-black dark:bg-white text-white dark:text-black rounded py-2">Send reset link</button>
          </>
        )}
      </form>
    </div>
  )
}


