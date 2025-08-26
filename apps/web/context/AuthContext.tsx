'use client'
import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { apiFetch } from '../lib/api'

type User = { 
  id?: string; 
  email?: string; 
  platformRole?: string | null;
  memberships?: Array<{ orgId: string; role: string }>;
}

type AuthCtx = {
  user: User | null
  accessToken: string | null
  setAccessToken: (t: string | null) => void
  setUser: (u: User | null) => void
  logout: () => Promise<void>
  isInitializing: boolean
}

const Ctx = createContext<AuthCtx | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [accessToken, setAccessToken] = useState<string | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [isInitializing, setIsInitializing] = useState(true)

  useEffect(() => {
    ;(async () => {
      try {
        // try current access token or cookie-based session
        let res = await fetch('/api/auth/me', { credentials: 'include', headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined })
        if (res.status === 401) {
          // attempt silent refresh (cookie-based) and capture new access token
          const r = await fetch('/api/auth/refresh', { method: 'POST', credentials: 'include' })
          let token: string | null = null
          try {
            const j = await r.clone().json()
            if (j?.accessToken) {
              token = j.accessToken
              setAccessToken(j.accessToken)
            }
          } catch {}
          res = await fetch('/api/auth/me', { credentials: 'include', headers: token ? { Authorization: `Bearer ${token}` } : undefined })
        }
        if (res.ok) setUser(await res.json())
      } catch {}
      finally {
        setIsInitializing(false)
      }
    })()
  }, [accessToken])

  const logout = async () => {
    try { await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }) } catch {}
    setAccessToken(null)
    setUser(null)
    if (typeof window !== 'undefined') window.location.href = '/login'
  }

  const value = useMemo(() => ({ user, accessToken, setAccessToken, setUser, logout, isInitializing }), [user, accessToken, isInitializing])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAuth() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useAuth must be used within AuthProvider')
  return v
}

export function useRequireAuth() {
  const v = useAuth()
  useEffect(() => {
    if (v.isInitializing) return
    if (!v.user && !v.accessToken) {
      // attempt cookie-based session via /auth/me happened in provider; if still null, redirect
      const id = setTimeout(() => {
        if (!v.user) window.location.href = '/login'
      }, 100)
      return () => clearTimeout(id)
    }
  }, [v.user, v.accessToken, v.isInitializing])
  return v
}


