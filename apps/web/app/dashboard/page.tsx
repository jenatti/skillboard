'use client'
import { useEffect } from 'react'
import { useRequireAuth } from '../../context/AuthContext'

export default function DashboardPage() {
  const { user, logout } = useRequireAuth()

  useEffect(() => {}, [user])

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-neutral-950 text-gray-900 dark:text-white">
      <div className="max-w-3xl mx-auto p-6">
        <div className="flex justify-between items-center py-4">
          <div className="font-semibold">Dashboard</div>
          <div className="space-x-4">
            <a className="text-blue-600" href="/dashboard">Dashboard</a>
            <button className="text-red-600" onClick={async () => { await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }); await logout(); }}>Logout</button>
          </div>
        </div>
        <div className="bg-white dark:bg-neutral-900 rounded shadow p-6 mt-6">
          <p>Hello{user?.email ? `, ${user.email}` : ''}</p>
        </div>
      </div>
    </div>
  )
}


