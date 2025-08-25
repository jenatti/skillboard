'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuth } from '../context/AuthContext'

export default function NavBar() {
  const pathname = usePathname()
  const { user, logout } = useAuth()
  const isActive = (href: string) => pathname === href || pathname?.startsWith(href + '/')
  return (
    <nav className="border-b bg-white">
      <div className="max-w-5xl mx-auto px-4 h-12 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/" className="font-semibold mr-2">SaaS Foundry</Link>
          {user && (
            <>
              <Link href="/dashboard" className={isActive('/dashboard')? 'text-black' : 'text-gray-600'}>Dashboard</Link>
              <Link href="/orgs" className={isActive('/orgs')? 'text-black' : 'text-gray-600'}>Orgs</Link>
            </>
          )}
        </div>
        <div className="flex items-center gap-3">
          {!user ? (
            <>
              <Link href="/login" className="text-gray-700">Login</Link>
              <Link href="/register" className="bg-black text-white px-3 py-1 rounded">Register</Link>
            </>
          ) : (
            <>
              <span className="text-sm text-gray-600 hidden sm:inline">{user.email}</span>
              <button
                onClick={async () => { try { await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }) } catch {} finally { await logout() } }}
                className="text-red-600"
              >Logout</button>
            </>
          )}
        </div>
      </div>
    </nav>
  )
}


