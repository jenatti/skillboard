'use client'
import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAuth } from '../../context/AuthContext'

export default function LoginPage() {
  const router = useRouter()
  const search = useSearchParams()
  const { setAccessToken, setUser } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password })
      })
      if (!res.ok) throw new Error('Login failed')
      // Me via same-origin proxy; cookie-based
      const me = await fetch('/api/auth/me', { credentials: 'include' })
      if (me.ok) setUser(await me.json())
      // ignore accessToken; we rely on cookies; keep in-memory if returned
      try { const j = await res.clone().json(); if (j.accessToken) setAccessToken(j.accessToken) } catch {}
      const next = search.get('next')
      router.replace(next || '/dashboard')
    } catch (err: any) {
      setError(err.message || 'Login error')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-neutral-950 p-4">
      <form onSubmit={onSubmit} className="w-full max-w-sm bg-white dark:bg-neutral-900 text-gray-900 dark:text-white shadow rounded p-6 space-y-4">
        <h1 className="text-xl font-semibold">Login</h1>
        {error && <div className="text-red-600 text-sm">{error}</div>}
        <input className="w-full border border-gray-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 rounded px-3 py-2" placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} />
        <input className="w-full border border-gray-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 rounded px-3 py-2" placeholder="Password" type="password" value={password} onChange={e=>setPassword(e.target.value)} />
        <button className="w-full bg-black dark:bg-white text-white dark:text-black rounded py-2">Sign in</button>
        <div className="text-sm text-gray-500 dark:text-gray-400 text-center">
          <a className="underline" href="/forgot">Forgot password?</a>
        </div>
      </form>
    </div>
  )
}


