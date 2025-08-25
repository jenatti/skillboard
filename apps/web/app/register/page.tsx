'use client'
import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAuth } from '../../context/AuthContext'

export default function RegisterPage() {
  const router = useRouter()
  const search = useSearchParams()
  const { setAccessToken, setUser } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [orgName, setOrgName] = useState('')
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password, orgName: orgName || undefined })
      })
      if (!res.ok) throw new Error('Register failed')
      const j = await res.clone().json().catch(() => ({}))
      if (j?.verifyEmailSent) {
        // stay on page and show message
        setError('Check your email to verify your account, then sign in.')
        return
      }
      const me = await fetch('/api/auth/me', { credentials: 'include' })
      if (me.ok) setUser(await me.json())
      if (j?.accessToken) setAccessToken(j.accessToken)
      const next = search.get('next')
      router.replace(next || '/dashboard')
    } catch (err: any) {
      setError(err.message || 'Register error')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-neutral-950 p-4">
      <form onSubmit={onSubmit} className="w-full max-w-sm bg-white dark:bg-neutral-900 text-gray-900 dark:text-white shadow rounded p-6 space-y-4">
        <h1 className="text-xl font-semibold">Create account</h1>
        {error && <div className="text-red-600 text-sm">{error}</div>}
        <input className="w-full border border-gray-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 rounded px-3 py-2" placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} />
        <input className="w-full border border-gray-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 rounded px-3 py-2" placeholder="Password" type="password" value={password} onChange={e=>setPassword(e.target.value)} />
        <input className="w-full border border-gray-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 rounded px-3 py-2" placeholder="Organization (optional)" value={orgName} onChange={e=>setOrgName(e.target.value)} />
        <button className="w-full bg-black dark:bg-white text-white dark:text-black rounded py-2">Sign up</button>
      </form>
    </div>
  )
}


