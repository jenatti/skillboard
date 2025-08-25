'use client'
import { useEffect, useState } from 'react'
import { useAuth } from '../../../context/AuthContext'
import { useToast } from '../../../components/ui/ToastProvider'
import { useRouter } from 'next/navigation'

export default function AcceptInvitePage() {
  const { user, accessToken, setUser, setAccessToken } = useAuth()
  const { toast } = useToast()
  const router = useRouter()
  const [token, setToken] = useState<string | null>(null)
  const [info, setInfo] = useState<{ orgName: string; role: string; orgId: string } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [password, setPassword] = useState('')
  const [pending, setPending] = useState(false)

  useEffect(() => {
    const url = new URL(window.location.href)
    const t = url.searchParams.get('token')
    setToken(t)
    if (t) {
      fetch(`/api/invites/token/${encodeURIComponent(t)}`, { credentials: 'include' })
        .then(r => r.ok ? r.json() : Promise.reject())
        .then(setInfo)
        .catch(() => setError('Invalid or expired invite'))
    }
  }, [])

  const loginUrl = `/login?next=${encodeURIComponent(`/invites/accept?token=${encodeURIComponent(token || '')}`)}`
  const registerUrl = `/register?next=${encodeURIComponent(`/invites/accept?token=${encodeURIComponent(token || '')}`)}`

  async function accept() {
    if (!token) return
    setError(null)
    const res = await fetch('/api/invites/accept', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json', ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}) }, body: JSON.stringify({ token }) })
    if (res.ok) {
      const j = await res.json().catch(() => ({} as any))
      const orgId = j?.orgId || info?.orgId
      toast({ title: 'Invite accepted' })
      router.push(orgId ? `/orgs/${orgId}/members` : '/dashboard')
    } else {
      setError('Failed to accept invite')
      toast({ title: 'Accept failed', variant: 'destructive' })
    }
  }

  async function registerAndAccept() {
    if (!token || !password) return
    setPending(true)
    try {
      const res = await fetch('/api/auth/register-from-invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ token, password })
      })
      if (!res.ok) throw new Error('Registration failed')
      const j = await res.json().catch(() => ({} as any))
      // capture session state client-side so NavBar updates immediately
      try {
        const me = await fetch('/api/auth/me', { credentials: 'include' })
        if (me.ok) setUser(await me.json())
      } catch {}
      if (j?.accessToken) setAccessToken(j.accessToken)
      toast({ title: 'Account created' })
      const orgId = j?.orgId || info?.orgId
      router.push(orgId ? `/orgs/${orgId}/members` : '/dashboard')
    } catch (e: any) {
      toast({ title: e?.message || 'Registration failed', variant: 'destructive' })
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="max-w-md mx-auto p-6">
      <h1 className="text-2xl font-semibold mb-4">Accept invite</h1>
      {info && (
        <div className="mb-4 text-gray-700">You're invited to join <strong>{info.orgName}</strong> as <strong>{info.role}</strong>.</div>
      )}
      {error && <div className="mb-3 text-red-600">{error}</div>}
      {!user ? (
        <div className="space-y-4">
          <a className="block bg-black text-white text-center px-4 py-2 rounded" href={loginUrl}>Login to continue</a>
          <div className="text-sm text-gray-500">Or create your account now</div>
          <div className="flex gap-2">
            <input className="border rounded px-3 py-2 flex-1" type="password" placeholder="Set a password" value={password} onChange={e=>setPassword(e.target.value)} />
            <button disabled={!password || pending} className="bg-black text-white px-4 py-2 rounded disabled:opacity-50" onClick={registerAndAccept}>Register & Accept</button>
          </div>
        </div>
      ) : (
        <button className="bg-black text-white px-4 py-2 rounded" onClick={accept} disabled={!token}>Accept Invite</button>
      )}
    </div>
  )
}


